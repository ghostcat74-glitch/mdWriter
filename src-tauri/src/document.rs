//! Odczyt i zapis plików na dysku.

use std::{
    fs,
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

use serde::Serialize;

use crate::{
    error::{AppError, Result},
    lang::tr,
};

const BOM: &str = "\u{feff}";

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Document {
    /// Tekst z końcami wierszy LF i bez BOM.
    text: String,
    crlf: bool,
    bom: bool,
    created: Option<u64>,
    modified: Option<u64>,
}

fn millis(time: std::io::Result<SystemTime>) -> Option<u64> {
    let since = time.ok()?.duration_since(UNIX_EPOCH).ok()?;
    u64::try_from(since.as_millis()).ok()
}

fn read(path: &Path) -> Result<Document> {
    let meta = fs::metadata(path)?;
    let raw = String::from_utf8(fs::read(path)?).map_err(|_| {
        AppError::other(tr(
            "Plik nie jest zapisany w kodowaniu UTF-8, więc nie można go bezpiecznie edytować.",
            "The file is not encoded in UTF-8, so it cannot be edited safely.",
        ))
    })?;
    let bom = raw.starts_with(BOM);
    let body = raw.strip_prefix(BOM).unwrap_or(&raw);
    let crlf_count = body.matches("\r\n").count();
    let lf_count = body.matches('\n').count() - crlf_count;
    Ok(Document {
        text: body.replace("\r\n", "\n").replace('\r', "\n"),
        crlf: crlf_count > lf_count,
        bom,
        created: millis(meta.created()),
        modified: millis(meta.modified()),
    })
}

/// Zapisuje plik i zwraca nową datę modyfikacji. Gdy podano `expected`, a plik
/// zmienił się od ostatniego odczytu, zwraca błąd `conflict` i niczego nie nadpisuje.
fn write(path: &Path, text: &str, crlf: bool, bom: bool, expected: Option<u64>) -> Result<Option<u64>> {
    if let (Some(expected), Ok(meta)) = (expected, fs::metadata(path))
        && millis(meta.modified()) != Some(expected)
    {
        return Err(AppError::new("conflict", tr(
            "Plik został zmieniony przez inny program.",
            "The file was changed by another program.",
        )));
    }
    let mut out = String::with_capacity(text.len() + 3);
    if bom {
        out.push_str(BOM);
    }
    if crlf {
        out.push_str(&text.replace('\n', "\r\n"));
    } else {
        out.push_str(text);
    }
    fs::write(path, out)?;
    Ok(millis(fs::metadata(path)?.modified()))
}

#[tauri::command(async)]
pub fn read_doc(path: PathBuf) -> Result<Document> {
    read(&path)
}

#[tauri::command(async)]
pub fn write_doc(
    path: PathBuf,
    text: String,
    crlf: bool,
    bom: bool,
    expected: Option<u64>,
) -> Result<Option<u64>> {
    write(&path, &text, crlf, bom, expected)
}

/// Wczytuje obraz z dysku; ścieżka względna liczy się od folderu dokumentu.
#[tauri::command(async)]
pub fn read_image(doc_path: Option<PathBuf>, src: String) -> Result<tauri::ipc::Response> {
    const EXTENSIONS: [&str; 9] = ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "avif", "ico"];
    let base = doc_path.as_deref().and_then(Path::parent).unwrap_or(Path::new(""));
    let path = base.join(src);
    let supported = path
        .extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| EXTENSIONS.contains(&e.to_ascii_lowercase().as_str()));
    if !path.is_absolute() || !supported {
        return Err(AppError::other(tr("Nieobsługiwany obraz.", "Unsupported image.")));
    }
    Ok(tauri::ipc::Response::new(fs::read(path)?))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trip_keeps_bom_and_crlf() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("a.md");
        let original = "\u{feff}# Zażółć\r\n\r\ntekst\r\n";
        fs::write(&path, original).unwrap();
        let doc = read(&path).unwrap();
        assert_eq!(doc.text, "# Zażółć\n\ntekst\n");
        write(&path, &doc.text, doc.crlf, doc.bom, doc.modified).unwrap();
        assert_eq!(fs::read_to_string(&path).unwrap(), original);
    }

    #[test]
    fn conflict_does_not_overwrite() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("a.md");
        fs::write(&path, "nowe").unwrap();
        let err = write(&path, "stare", false, false, Some(1)).unwrap_err();
        assert_eq!(err.kind, "conflict");
        assert_eq!(fs::read_to_string(&path).unwrap(), "nowe");
    }

    #[test]
    fn rejects_non_utf8_and_reports_missing() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("a.md");
        fs::write(&path, [0xb9, 0xe6]).unwrap();
        assert_eq!(read(&path).unwrap_err().kind, "other");
        assert_eq!(read(&dir.path().join("brak.md")).unwrap_err().kind, "notFound");
    }
}

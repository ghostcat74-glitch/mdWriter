//! Segregator: kategorie, lista plików i niezapisane szkice (`library.json`).

use std::{
    env, fs,
    path::{Path, PathBuf},
};

use serde::{Deserialize, Serialize};

use crate::{
    error::{AppError, Result},
    lang::tr,
};

#[derive(Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Category {
    id: String,
    name: String,
    /// Kategoria nadrzędna; starsze segregatory jej nie mają.
    #[serde(default)]
    parent: Option<String>,
    created: u64,
    modified: u64,
    #[serde(default)]
    expanded: bool,
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct FileEntry {
    id: String,
    name: String,
    /// `None`, dopóki plik nie został zapisany na dysku.
    path: Option<String>,
    category: Option<String>,
    created: u64,
    /// Niezapisana treść, żeby nie zginęła po zamknięciu programu.
    draft: Option<String>,
    /// Data modyfikacji pliku na dysku, z której pochodzi szkic.
    draft_base: Option<u64>,
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Library {
    categories: Vec<Category>,
    files: Vec<FileEntry>,
    sort: String,
    mode: String,
    /// Tryb jasny lub ciemny; starsze segregatory go nie mają.
    #[serde(default)]
    theme: String,
    active: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Loaded {
    library: Option<Library>,
    /// Ścieżka kopii uszkodzonego pliku, jeśli trzeba było zacząć od nowa.
    recovered: Option<PathBuf>,
}

pub fn data_dir() -> Result<PathBuf> {
    if let Some(dir) = env::var_os("MDWRITER_DATA_DIR") {
        return Ok(dir.into());
    }
    dirs::data_dir()
        .map(|d| d.join("com.mdwriter.desktop"))
        .ok_or_else(|| AppError::other(tr("Nie znaleziono folderu danych użytkownika.", "The user data folder was not found.")))
}

fn load(dir: &Path) -> Result<Loaded> {
    let path = dir.join("library.json");
    let bytes = match fs::read(&path) {
        Ok(bytes) => bytes,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            return Ok(Loaded { library: None, recovered: None });
        }
        Err(e) => return Err(e.into()),
    };
    match serde_json::from_slice(&bytes) {
        Ok(library) => Ok(Loaded { library: Some(library), recovered: None }),
        Err(e) => {
            log::error!("uszkodzony library.json: {e}");
            let stamp = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map_or(0, |d| d.as_secs());
            let backup = dir.join(format!("library.uszkodzony-{stamp}.json"));
            fs::rename(&path, &backup)?;
            Ok(Loaded { library: None, recovered: Some(backup) })
        }
    }
}

fn save(dir: &Path, library: &Library) -> Result<()> {
    fs::create_dir_all(dir)?;
    let json = serde_json::to_vec_pretty(library).map_err(|e| AppError::other(e.to_string()))?;
    // Zapis przez plik tymczasowy, żeby przerwanie nie uszkodziło segregatora.
    let tmp = dir.join("library.json.tmp");
    fs::write(&tmp, json)?;
    fs::rename(&tmp, dir.join("library.json"))?;
    Ok(())
}

#[tauri::command(async)]
pub fn load_library() -> Result<Loaded> {
    load(&data_dir()?)
}

#[tauri::command(async)]
pub fn save_library(library: Library) -> Result<()> {
    save(&data_dir()?, &library)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn save_then_load() {
        let dir = tempfile::tempdir().unwrap();
        assert!(load(dir.path()).unwrap().library.is_none());
        let library = Library {
            categories: vec![Category {
                id: "c".into(),
                name: "Dom".into(),
                parent: Some("p".into()),
                created: 1,
                modified: 2,
                expanded: true,
            }],
            files: vec![],
            sort: "name".into(),
            mode: "live".into(),
            theme: "dark".into(),
            active: None,
        };
        save(dir.path(), &library).unwrap();
        assert_eq!(load(dir.path()).unwrap().library, Some(library));
    }

    #[test]
    fn corrupt_file_is_kept_as_backup() {
        let dir = tempfile::tempdir().unwrap();
        fs::write(dir.path().join("library.json"), "{zepsute").unwrap();
        let loaded = load(dir.path()).unwrap();
        assert!(loaded.library.is_none());
        assert_eq!(fs::read_to_string(loaded.recovered.unwrap()).unwrap(), "{zepsute");
    }
}

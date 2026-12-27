//! Język programu. Wspólny z instalatorem: oba używają tego samego wpisu w rejestrze.

use std::sync::atomic::{AtomicBool, Ordering};

use windows::Win32::Globalization::GetUserDefaultUILanguage;
use winreg::{RegKey, enums::HKEY_CURRENT_USER};

use crate::error::Result;

const KEY: &str = r"Software\mdWriter\mdWriter";
const VALUE: &str = "Installer Language";
const ENGLISH: u16 = 1033;
const POLISH: u16 = 1045;

static IS_ENGLISH: AtomicBool = AtomicBool::new(false);

/// Wybiera tekst w bieżącym języku.
pub fn tr(polish: &'static str, english: &'static str) -> &'static str {
    if IS_ENGLISH.load(Ordering::Relaxed) { english } else { polish }
}

/// Młodsze 10 bitów to język, starsze to jego odmiana regionalna.
fn is_polish(id: u16) -> bool {
    id & 0x3ff == POLISH & 0x3ff
}

/// Język wybrany w instalatorze lub programie, a bez wyboru język Windows.
#[tauri::command]
pub fn language() -> &'static str {
    let chosen = RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(KEY)
        .and_then(|key| key.get_value::<String, _>(VALUE))
        .ok()
        .and_then(|id| id.parse().ok());
    // SAFETY: funkcja nie przyjmuje argumentów i zawsze zwraca identyfikator.
    let id = chosen.unwrap_or_else(|| unsafe { GetUserDefaultUILanguage() });
    IS_ENGLISH.store(!is_polish(id), Ordering::Relaxed);
    tr("pl", "en")
}

#[tauri::command]
pub fn set_language(language: String) -> Result<()> {
    let id = if language == "en" { ENGLISH } else { POLISH };
    let (key, _) = RegKey::predef(HKEY_CURRENT_USER).create_subkey(KEY)?;
    key.set_value(VALUE, &id.to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn recognises_polish() {
        assert!(is_polish(POLISH));
        assert!(!is_polish(ENGLISH));
        assert!(!is_polish(2057));
    }
}

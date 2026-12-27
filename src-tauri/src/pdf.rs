//! Eksport bieżącej zawartości strony (arkusz `@media print`) do PDF przez WebView2.

use std::{path::PathBuf, sync::mpsc, time::Duration};

use tauri::WebviewWindow;
use webview2_com::{
    CoTaskMemPWSTR, Microsoft::Web::WebView2::Win32::ICoreWebView2_7, PrintToPdfCompletedHandler,
};
use windows_core_webview::Interface;

use crate::{
    error::{AppError, Result},
    lang::tr,
};

#[tauri::command(async)]
pub fn export_pdf(window: WebviewWindow, path: PathBuf) -> Result<()> {
    let (tx, rx) = mpsc::channel::<std::result::Result<bool, String>>();
    let target = path.to_string_lossy().into_owned();
    window
        .with_webview(move |webview| {
            let done = tx.clone();
            let handler = PrintToPdfCompletedHandler::create(Box::new(move |status, ok| {
                let _ = done.send(status.map(|()| ok).map_err(|e| e.to_string()));
                Ok(())
            }));
            let target = CoTaskMemPWSTR::from(target.as_str());
            // SAFETY: with_webview wykonuje się w wątku interfejsu, a ścieżka żyje do końca wywołania.
            let started = unsafe {
                webview
                    .controller()
                    .CoreWebView2()
                    .and_then(|core| core.cast::<ICoreWebView2_7>())
                    .and_then(|core| core.PrintToPdf(*target.as_ref().as_pcwstr(), None, &handler))
            };
            if let Err(e) = started {
                let _ = tx.send(Err(e.to_string()));
            }
        })
        .map_err(|e| AppError::other(e.to_string()))?;
    match rx.recv_timeout(Duration::from_secs(60)) {
        Ok(Ok(true)) => Ok(()),
        Ok(Ok(false)) => Err(AppError::other(tr(
            "Nie udało się zapisać PDF. Sprawdź, czy plik nie jest otwarty w innym programie.",
            "Could not save the PDF. Check whether the file is open in another program.",
        ))),
        Ok(Err(message)) => Err(AppError::other(message)),
        Err(_) => Err(AppError::other(tr("Tworzenie PDF trwało zbyt długo.", "Creating the PDF took too long."))),
    }
}

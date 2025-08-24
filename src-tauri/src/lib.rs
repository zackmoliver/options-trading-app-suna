use tauri::{WebviewUrl, WebviewWindowBuilder};

#[tauri::command]
fn ping() -> &'static str { "pong" }

pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_log::Builder::new().build())
    // Create a main window explicitly so the app actually shows up.
    // In dev, `WebviewUrl::App("/")` loads your Next dev server (devUrl) at "/".
    // In build, it loads files from `frontendDist` at "/".
    .setup(|app| {
      WebviewWindowBuilder::new(app, "main", WebviewUrl::App("/".into()))
        .title("Options Trading GUI")
        .inner_size(1280.0, 800.0)
        .resizable(true)
        .build()?;
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![ping])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

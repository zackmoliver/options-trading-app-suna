use std::{fs, sync::atomic::{AtomicBool, Ordering}};
use tauri::{Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

// ---------------- Ticks ----------------

static TICKS_ENABLED: AtomicBool = AtomicBool::new(true);

#[derive(serde::Serialize, Clone)]
struct Tick { ts_ms: u128 }

fn now_ms() -> u128 {
  std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH).unwrap()
    .as_millis()
}

#[tauri::command]
fn start_ticks() {
  TICKS_ENABLED.store(true, Ordering::Relaxed);
  log::info!("ticks started");
}

#[tauri::command]
fn stop_ticks() {
  TICKS_ENABLED.store(false, Ordering::Relaxed);
  log::info!("ticks stopped");
}

// ---------------- Portfolio ----------------

#[derive(serde::Serialize, serde::Deserialize, Clone, Default)]
struct Transaction {
  ts_ms: u128,
  kind: String,        // "adjust" | "deposit" | "withdraw"
  amount: f64,
  note: Option<String>,
}

#[derive(serde::Serialize, serde::Deserialize, Clone)]
struct Portfolio {
  starting_balance: f64,
  cash: f64,
  transactions: Vec<Transaction>,
}

impl Default for Portfolio {
  fn default() -> Self {
    Self {
      starting_balance: 10_000.0,
      cash: 10_000.0,
      transactions: vec![],
    }
  }
}

const EVT_PORTFOLIO_UPDATED: &str = "portfolio_updated";

fn portfolio_path(app: &tauri::AppHandle) -> Result<std::path::PathBuf, String> {
  let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
  fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
  Ok(dir.join("portfolio.json"))
}

fn read_portfolio(app: &tauri::AppHandle) -> Result<Portfolio, String> {
  let file = portfolio_path(app)?;
  if !file.exists() {
    let p = Portfolio::default();
    fs::write(&file, serde_json::to_string_pretty(&p).unwrap()).map_err(|e| e.to_string())?;
    return Ok(p);
  }
  let txt = fs::read_to_string(&file).map_err(|e| e.to_string())?;
  Ok(serde_json::from_str(&txt).unwrap_or_default())
}

fn write_portfolio(app: &tauri::AppHandle, p: &Portfolio) -> Result<(), String> {
  let file = portfolio_path(app)?;
  let json = serde_json::to_string_pretty(p).map_err(|e| e.to_string())?;
  fs::write(file, json).map_err(|e| e.to_string())
}

#[tauri::command]
fn portfolio_get(app: tauri::AppHandle) -> Result<Portfolio, String> {
  read_portfolio(&app)
}

#[tauri::command]
fn portfolio_set_start(app: tauri::AppHandle, amount: f64) -> Result<Portfolio, String> {
  if amount < 0.0 { return Err("Starting balance cannot be negative".into()); }
  let mut p = read_portfolio(&app)?;
  p.starting_balance = amount;
  p.cash = amount;
  p.transactions.clear();
  p.transactions.push(Transaction {
    ts_ms: now_ms(),
    kind: "adjust".into(),
    amount,
    note: Some("Set starting balance".into()),
  });
  write_portfolio(&app, &p)?;
  let _ = app.emit(EVT_PORTFOLIO_UPDATED, &p);
  Ok(p)
}

#[tauri::command]
fn portfolio_deposit(app: tauri::AppHandle, amount: f64, note: Option<String>) -> Result<Portfolio, String> {
  if amount <= 0.0 { return Err("Deposit amount must be positive".into()); }
  let mut p = read_portfolio(&app)?;
  p.cash += amount;
  p.transactions.push(Transaction { ts_ms: now_ms(), kind: "deposit".into(), amount, note });
  write_portfolio(&app, &p)?;
  let _ = app.emit(EVT_PORTFOLIO_UPDATED, &p);
  Ok(p)
}

#[tauri::command]
fn portfolio_withdraw(app: tauri::AppHandle, amount: f64, note: Option<String>) -> Result<Portfolio, String> {
  if amount <= 0.0 { return Err("Withdraw amount must be positive".into()); }
  let mut p = read_portfolio(&app)?;
  if amount > p.cash { return Err("Insufficient cash for withdrawal".into()); }
  p.cash -= amount;
  p.transactions.push(Transaction { ts_ms: now_ms(), kind: "withdraw".into(), amount, note });
  write_portfolio(&app, &p)?;
  let _ = app.emit(EVT_PORTFOLIO_UPDATED, &p);
  Ok(p)
}

#[tauri::command]
fn portfolio_reset(app: tauri::AppHandle) -> Result<Portfolio, String> {
  let mut p = read_portfolio(&app)?;
  p.cash = p.starting_balance;
  p.transactions.clear();
  p.transactions.push(Transaction {
    ts_ms: now_ms(),
    kind: "adjust".into(),
    amount: p.cash,
    note: Some("Reset to starting balance".into()),
  });
  write_portfolio(&app, &p)?;
  let _ = app.emit(EVT_PORTFOLIO_UPDATED, &p);
  Ok(p)
}

// ------------- demo commands -------------

#[tauri::command]
fn ping() -> &'static str { "pong" }

#[tauri::command]
fn greet(name: String) -> String { format!("hello, {name}") }

#[tauri::command]
fn add(a: i32, b: i32) -> i32 { a + b }

#[derive(serde::Serialize)]
struct AppInfo { name: &'static str, version: &'static str, os: &'static str, arch: &'static str }

#[tauri::command]
fn app_info() -> AppInfo {
  AppInfo {
    name: env!("CARGO_PKG_NAME"),
    version: env!("CARGO_PKG_VERSION"),
    os: std::env::consts::OS,
    arch: std::env::consts::ARCH,
  }
}

// ---------------- App bootstrap ----------------

pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_log::Builder::new().build())
    .setup(|app| {
      WebviewWindowBuilder::new(app, "main", WebviewUrl::App("/".into()))
        .title("Options Trading GUI")
        .inner_size(1280.0, 800.0)
        .resizable(true)
        .build()?;

      // background ticker emitting a "tick" event each second when enabled
      let handle = app.handle().clone();
      std::thread::spawn(move || loop {
        if TICKS_ENABLED.load(Ordering::Relaxed) {
          let _ = handle.emit("tick", Tick { ts_ms: now_ms() });
        }
        std::thread::sleep(std::time::Duration::from_secs(1));
      });

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      // demo
      ping, greet, add, app_info,
      // portfolio
      portfolio_get, portfolio_set_start, portfolio_deposit, portfolio_withdraw, portfolio_reset,
      // ticks
      start_ticks, stop_ticks
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

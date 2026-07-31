use crate::utils::paths::get_logs_dir;
use tracing_appender::rolling;
use tracing_subscriber::{fmt, layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};

/// Inicializa el sistema de logging estructurado con archivo rotativo diario
pub fn init_logging() {
    let logs_dir = get_logs_dir();
    let file_appender = rolling::daily(logs_dir, "launcher.log");
    let (non_blocking, _guard) = tracing_appender::non_blocking(file_appender);

    // Box::leak para que la guardia se mantenga viva durante la ejecución de la app
    Box::leak(Box::new(_guard));

    let file_layer = fmt::layer()
        .with_writer(non_blocking)
        .with_ansi(false);

    let stdout_layer = fmt::layer()
        .with_ansi(true);

    let env_filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| EnvFilter::new("info,ambar_launcher=debug"));

    tracing_subscriber::registry()
        .with(env_filter)
        .with(file_layer)
        .with(stdout_layer)
        .init();

    tracing::info!("Sistema de logging rotativo inicializado correctamente");
}

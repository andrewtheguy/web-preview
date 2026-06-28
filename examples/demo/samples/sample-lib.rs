// Rust
pub fn previewable(ext: &str) -> bool {
    matches!(ext, "png" | "md" | "wav" | "pdf")
}

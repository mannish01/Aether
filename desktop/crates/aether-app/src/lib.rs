use aether_ai::{parse_commands, plan_project_from_script};
use aether_audio::{extract_waveform_peaks, generate_ambient_bed};
use aether_core::{EditorCommand, EditorHistory, Project};
use aether_media::build_credits_text;
use aether_render::{build_srt, render_project_mp4};
use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::sync::Mutex;

/// Thread-safe desktop application state shared by Tauri IPC commands or local bridge.
pub struct AppState {
    history: Mutex<EditorHistory>,
}

impl AppState {
    pub fn new(project: Project) -> Self {
        Self {
            history: Mutex::new(EditorHistory::new(project)),
        }
    }

    pub fn get_project(&self) -> Project {
        self.history.lock().unwrap().project.clone()
    }

    pub fn load_from_script(&self, title: &str, style: &str, script: &str) -> Project {
        let project = plan_project_from_script(title, style, script);
        let mut h = self.history.lock().unwrap();
        *h = EditorHistory::new(project.clone());
        project
    }

    pub fn apply_command(&self, cmd: EditorCommand) -> Result<Project> {
        let mut h = self.history.lock().unwrap();
        h.apply(cmd)?;
        Ok(h.project.clone())
    }

    pub fn apply_ai_prompt(&self, prompt: &str, selected_idx: usize) -> Result<(Project, usize)> {
        let mut h = self.history.lock().unwrap();
        let cmds = parse_commands(prompt, &h.project, selected_idx);
        let count = cmds.len();
        for cmd in cmds {
            h.apply(cmd)?;
        }
        Ok((h.project.clone(), count))
    }

    pub fn undo(&self) -> (Project, bool) {
        let mut h = self.history.lock().unwrap();
        let ok = h.undo();
        (h.project.clone(), ok)
    }

    pub fn redo(&self) -> (Project, bool) {
        let mut h = self.history.lock().unwrap();
        let ok = h.redo();
        (h.project.clone(), ok)
    }

    pub fn export_credits(&self) -> String {
        let h = self.history.lock().unwrap();
        build_credits_text(&h.project)
    }

    pub fn export_srt(&self) -> String {
        let h = self.history.lock().unwrap();
        build_srt(&h.project)
    }

    pub fn render_mp4(&self, output_path: &Path) -> Result<()> {
        let project = self.get_project();
        render_project_mp4(&project, output_path)
    }

    pub fn waveform(&self, audio_path: &Path, bars: usize) -> Result<Vec<f32>> {
        extract_waveform_peaks(audio_path, bars)
    }

    pub fn synthesize_score(&self, output_path: &Path, duration_sec: f64) -> Result<()> {
        generate_ambient_bed(output_path, duration_sec)
    }
}

/// Typed IPC request envelope for Tauri / WebView messaging.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum IpcRequest {
    GetProject,
    ApplyPrompt { prompt: String, selected_idx: usize },
    Undo,
    Redo,
    ExportCredits,
    ExportSrt,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn app_state_ai_prompt_and_undo_flow() {
        let state = AppState::new(Project::demo());
        let (updated, applied) = state.apply_ai_prompt("set all shots to 3s", 0).unwrap();
        assert_eq!(applied, 1);
        assert_eq!(updated.total_duration(), 9.0);

        let (reverted, ok) = state.undo();
        assert!(ok);
        assert_eq!(reverted.total_duration(), 12.0);
    }
}

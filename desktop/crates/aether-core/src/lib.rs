use anyhow::{bail, Result};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum ClipKind {
    Photo,
    Video,
    Map,
    TitleCard,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Motion {
    ZoomIn,
    ZoomOut,
    PanLeft,
    PanRight,
    Static,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Transition {
    Cut,
    Fade,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ColorGrade {
    pub brightness: f32, // 0.5 .. 1.5 (1.0 neutral)
    pub contrast: f32,   // 0.6 .. 1.6 (1.0 neutral)
    pub saturation: f32, // 0.0 .. 1.8 (1.0 neutral)
}

impl Default for ColorGrade {
    fn default() -> Self {
        Self {
            brightness: 1.0,
            contrast: 1.0,
            saturation: 1.0,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Clip {
    pub id: String,
    pub start: f64,
    pub end: f64,
    pub kind: ClipKind,
    pub text: String,
    pub subtitle: String,
    pub query: String,
    pub media_path: Option<String>,
    pub credit: String,
    pub motion: Motion,
    pub transition: Transition,
    pub grade: ColorGrade,
    pub location: Option<String>,
    pub coords: Option<[f64; 2]>,
}

impl Clip {
    pub fn duration(&self) -> f64 {
        (self.end - self.start).max(0.5)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Marker {
    pub id: String,
    pub time: f64,
    pub label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Project {
    pub title: String,
    pub style: String,
    pub width: u32,
    pub height: u32,
    pub fps: u32,
    pub voiceover_path: Option<String>,
    pub clips: Vec<Clip>,
    pub markers: Vec<Marker>,
}

impl Project {
    pub fn total_duration(&self) -> f64 {
        self.clips.last().map(|c| c.end).unwrap_or(0.0)
    }

    /// Deterministically retimes all clips back-to-back from t = 0.0.
    pub fn retime(&mut self) {
        let mut cursor: f64 = 0.0;
        for clip in &mut self.clips {
            let dur = (clip.end - clip.start).max(1.5);
            clip.start = (cursor * 10.0).round() / 10.0;
            clip.end = ((cursor + dur) * 10.0).round() / 10.0;
            cursor = clip.end;
        }
    }

    pub fn demo() -> Self {
        let mut project = Self {
            title: "The Missing Mona Lisa (1911)".to_string(),
            style: "true-crime".to_string(),
            width: 1920,
            height: 1080,
            fps: 30,
            voiceover_path: None,
            markers: vec![Marker {
                id: "m1".to_string(),
                time: 0.0,
                label: "Opening".to_string(),
            }],
            clips: vec![
                Clip {
                    id: "shot_1".to_string(),
                    start: 0.0,
                    end: 4.0,
                    kind: ClipKind::TitleCard,
                    text: "The Missing Mona Lisa".to_string(),
                    subtitle: "PARIS · 1911".to_string(),
                    query: "Louvre Museum 1911".to_string(),
                    media_path: None,
                    credit: "Aether Typography".to_string(),
                    motion: Motion::ZoomIn,
                    transition: Transition::Fade,
                    grade: ColorGrade::default(),
                    location: Some("Paris, France".to_string()),
                    coords: Some([2.35, 48.86]),
                },
                Clip {
                    id: "shot_2".to_string(),
                    start: 4.0,
                    end: 8.0,
                    kind: ClipKind::Photo,
                    text: "For twenty-eight hours, nobody noticed the empty nails.".to_string(),
                    subtitle: "SALON CARRE".to_string(),
                    query: "Mona Lisa Louvre".to_string(),
                    media_path: None,
                    credit: "Wikimedia Commons (Public Domain)".to_string(),
                    motion: Motion::PanLeft,
                    transition: Transition::Fade,
                    grade: ColorGrade {
                        brightness: 0.92,
                        contrast: 1.18,
                        saturation: 0.25,
                    },
                    location: None,
                    coords: None,
                },
                Clip {
                    id: "shot_3".to_string(),
                    start: 8.0,
                    end: 12.0,
                    kind: ClipKind::Map,
                    text: "Two years later, a letter arrived in Florence.".to_string(),
                    subtitle: "FLORENCE · 1913".to_string(),
                    query: "Florence Italy 1913".to_string(),
                    media_path: None,
                    credit: "Aether Cartography".to_string(),
                    motion: Motion::ZoomIn,
                    transition: Transition::Fade,
                    grade: ColorGrade::default(),
                    location: Some("Florence, Italy".to_string()),
                    coords: Some([11.25, 43.77]),
                },
            ],
        };
        project.retime();
        project
    }
}

/// Typed, serializable edit commands shared by the GUI, CLI, and AI agent.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum EditorCommand {
    SetDurationAll { duration: f64 },
    SetTransitionAll { transition: Transition },
    SetClipDuration { index: usize, duration: f64 },
    SetClipMotion { index: usize, motion: Motion },
    SetClipGrade { index: usize, grade: ColorGrade },
    SplitClip { index: usize },
    DeleteClip { index: usize },
    MoveClip { from: usize, to: usize },
    AddMarker { time: f64, label: String },
}

/// Event-sourced Undo / Redo stack storing project snapshots cleanly.
#[derive(Debug, Clone)]
pub struct EditorHistory {
    past: Vec<Project>,
    future: Vec<Project>,
    pub project: Project,
    max_depth: usize,
}

impl EditorHistory {
    pub fn new(project: Project) -> Self {
        Self {
            past: Vec::new(),
            future: Vec::new(),
            project,
            max_depth: 50,
        }
    }

    pub fn apply(&mut self, cmd: EditorCommand) -> Result<()> {
        let prev = self.project.clone();
        match cmd {
            EditorCommand::SetDurationAll { duration } => {
                let d = duration.clamp(1.5, 30.0);
                for clip in &mut self.project.clips {
                    clip.end = clip.start + d;
                }
                self.project.retime();
            }
            EditorCommand::SetTransitionAll { transition } => {
                for clip in &mut self.project.clips {
                    clip.transition = transition.clone();
                }
            }
            EditorCommand::SetClipDuration { index, duration } => {
                let clip = self
                    .project
                    .clips
                    .get_mut(index)
                    .ok_or_else(|| anyhow::anyhow!("clip index {} out of bounds", index))?;
                clip.end = clip.start + duration.clamp(1.5, 30.0);
                self.project.retime();
            }
            EditorCommand::SetClipMotion { index, motion } => {
                let clip = self
                    .project
                    .clips
                    .get_mut(index)
                    .ok_or_else(|| anyhow::anyhow!("clip index {} out of bounds", index))?;
                clip.motion = motion;
            }
            EditorCommand::SetClipGrade { index, grade } => {
                let clip = self
                    .project
                    .clips
                    .get_mut(index)
                    .ok_or_else(|| anyhow::anyhow!("clip index {} out of bounds", index))?;
                clip.grade = grade;
            }
            EditorCommand::SplitClip { index } => {
                let clip = self
                    .project
                    .clips
                    .get(index)
                    .cloned()
                    .ok_or_else(|| anyhow::anyhow!("clip index {} out of bounds", index))?;
                let dur = clip.duration();
                if dur < 3.0 {
                    bail!("clip is too short to split (minimum 3.0s)");
                }
                let half = (dur / 2.0 * 10.0).round() / 10.0;
                let mut first = clip.clone();
                first.end = first.start + half;
                let mut second = clip;
                second.id = format!("{}_b", second.id);
                second.start = first.end;
                second.end = first.start + dur;
                self.project.clips.splice(index..=index, [first, second]);
                self.project.retime();
            }
            EditorCommand::DeleteClip { index } => {
                if self.project.clips.len() <= 1 {
                    bail!("cannot delete the last remaining clip");
                }
                if index >= self.project.clips.len() {
                    bail!("clip index {} out of bounds", index);
                }
                self.project.clips.remove(index);
                self.project.retime();
            }
            EditorCommand::MoveClip { from, to } => {
                let len = self.project.clips.len();
                if from >= len || to >= len {
                    bail!("move index out of bounds");
                }
                let item = self.project.clips.remove(from);
                self.project.clips.insert(to, item);
                self.project.retime();
            }
            EditorCommand::AddMarker { time, label } => {
                let id = format!("m_{}", self.project.markers.len() + 1);
                self.project.markers.push(Marker {
                    id,
                    time: time.max(0.0),
                    label,
                });
            }
        }

        if self.past.len() >= self.max_depth {
            self.past.remove(0);
        }
        self.past.push(prev);
        self.future.clear();
        Ok(())
    }

    pub fn undo(&mut self) -> bool {
        if let Some(prev) = self.past.pop() {
            let current = std::mem::replace(&mut self.project, prev);
            self.future.push(current);
            true
        } else {
            false
        }
    }

    pub fn redo(&mut self) -> bool {
        if let Some(next) = self.future.pop() {
            let current = std::mem::replace(&mut self.project, next);
            self.past.push(current);
            true
        } else {
            false
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn retime_and_undo_redo_work() {
        let mut h = EditorHistory::new(Project::demo());
        let initial_total = h.project.total_duration();
        assert_eq!(initial_total, 12.0);

        h.apply(EditorCommand::SetDurationAll { duration: 3.0 }).unwrap();
        assert_eq!(h.project.total_duration(), 9.0);

        assert!(h.undo());
        assert_eq!(h.project.total_duration(), 12.0);

        assert!(h.redo());
        assert_eq!(h.project.total_duration(), 9.0);
    }

    #[test]
    fn split_and_delete_clip_work() {
        let mut h = EditorHistory::new(Project::demo());
        h.apply(EditorCommand::SplitClip { index: 0 }).unwrap();
        assert_eq!(h.project.clips.len(), 4);
        assert_eq!(h.project.clips[0].duration(), 2.0);
        assert_eq!(h.project.clips[1].duration(), 2.0);

        h.apply(EditorCommand::DeleteClip { index: 1 }).unwrap();
        assert_eq!(h.project.clips.len(), 3);
    }
}

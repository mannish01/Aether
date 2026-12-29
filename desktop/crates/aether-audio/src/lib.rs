use anyhow::{bail, Context, Result};
use std::path::Path;
use std::process::Command;

/// Extracts normalized waveform peak values (0.0..=1.0) from an audio file using FFmpeg.
pub fn extract_waveform_peaks(path: &Path, bars: usize) -> Result<Vec<f32>> {
    if !path.exists() {
        bail!("audio file not found: {}", path.display());
    }
    let bars = bars.max(8);

    // Decode mono signed 16-bit PCM @ 2000Hz to stdout (tiny & fast)
    let out = Command::new("ffmpeg")
        .args([
            "-v",
            "error",
            "-i",
            path.to_str().context("invalid audio path")?,
            "-ac",
            "1",
            "-ar",
            "2000",
            "-f",
            "s16le",
            "-",
        ])
        .output()
        .context("failed to run ffmpeg for waveform extraction")?;

    if !out.status.success() {
        bail!("ffmpeg failed decoding audio {}", path.display());
    }

    let samples: Vec<f32> = out
        .stdout
        .chunks_exact(2)
        .map(|chunk| (i16::from_le_bytes([chunk[0], chunk[1]]) as f32 / 32768.0).abs())
        .collect();

    if samples.is_empty() {
        return Ok(vec![0.0; bars]);
    }

    let block = (samples.len() / bars).max(1);
    let mut peaks = Vec::with_capacity(bars);
    for i in 0..bars {
        let start = i * block;
        let end = (start + block).min(samples.len());
        let max_val = samples[start..end]
            .iter()
            .copied()
            .fold(0.0_f32, f32::max);
        peaks.push(max_val.clamp(0.0, 1.0));
    }

    Ok(peaks)
}

/// Generates a royalty-free synthesized ambient documentary score bed (.wav) via FFmpeg.
pub fn generate_ambient_bed(output_path: &Path, duration_sec: f64) -> Result<()> {
    let dur = duration_sec.max(1.0);
    let expr = format!(
        "aevalsrc='0.14*sin(2*PI*55*t)+0.08*sin(2*PI*82.41*t)+0.04*sin(2*PI*110*t+0.5*sin(2*PI*0.2*t))':s=44100:d={:.2}",
        dur
    );
    let status = Command::new("ffmpeg")
        .args([
            "-y",
            "-loglevel",
            "error",
            "-f",
            "lavfi",
            "-i",
            &expr,
            "-af",
            &format!("afade=t=in:st=0:d=1.0,afade=t=out:st={:.2}:d=1.2", (dur - 1.2).max(0.1)),
        ])
        .arg(output_path)
        .status()
        .context("failed to synthesize ambient score bed")?;

    if !status.success() {
        bail!("ffmpeg failed generating ambient score");
    }
    Ok(())
}

/// Builds an FFmpeg sidechain-ducking filtergraph mixing voice-over over ambient music.
pub fn build_ducked_audio_filter(music_volume: f32) -> String {
    let vol = music_volume.clamp(0.05, 0.8);
    format!(
        "[1:a]volume={:.2}[bg];[bg][0:a]sidechaincompress=threshold=0.05:ratio=6:attack=25:release=300[ducked];[0:a][ducked]amix=inputs=2:duration=first:dropout_transition=2[aout]",
        vol
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_valid_ducking_filter() {
        let f = build_ducked_audio_filter(0.25);
        assert!(f.contains("sidechaincompress"));
        assert!(f.contains("volume=0.25"));
    }
}

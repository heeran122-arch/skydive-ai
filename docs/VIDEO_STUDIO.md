# Virtual Filming and Video Editing

## Virtual Filming Studio

The Filming Studio provides user-started capture:

- Select a screen, application window, or game through the browser's screen picker.
- Record a camera using the browser camera permission prompt.
- Optionally request audio where the capture source exposes it.
- Preview the live capture and the completed recording.
- Save the recording as WebM.

Recording is not automatic. The user must open the studio, select a source, approve the browser permission prompt, and press Start recording. Press Stop to finish. If the selected screen-sharing source ends, the recorder stops.

Browser support varies. Some browsers do not support screen capture or system-audio capture. This feature does not control a game or synthesize camera movement inside a game. Roblox/ER:LC camera automation and scripted virtual camera paths are not implemented.

## Video Editor

The first editor version supports:

- Import multiple local video files.
- Preview the selected source clip.
- Set clip in/out points.
- Split a clip at the preview playhead.
- Reorder clips and remove clips from the edit.
- Add a simple title overlay.
- Render the ordered timeline to a WebM file with available source audio.

The editor does not modify original files. Export renders in real time in the browser, so the page must remain open until export completes. Large/high-resolution projects may use substantial memory and take a long time. Use a current desktop browser for best compatibility.

## Not implemented yet

The following items remain future work and must not be described as complete:

- Timeline drag-and-drop and frame-accurate editing.
- Transitions, keyframes, color grading, effects, stabilization, and blur.
- Multi-track audio, music, voiceover, SFX, ducking, and mixing controls.
- Automatic captions, subtitle editing, and caption styling.
- Advanced title/logo motion graphics.
- Proxy media, project autosave/reopen, and robust crash recovery.
- Native FFmpeg-based high-quality export, multiple codecs, and hardware acceleration.
- Automated Roblox/ER:LC camera paths and shot sequencing.

## Privacy and safety

- Capture starts only after a direct user action and a browser permission prompt.
- Skydive does not silently record or start recording on launch.
- Local source files remain on the device; timeline export runs locally in the browser.
- Exported files are new outputs. Original media files are not overwritten.
- Do not record other people or private content without appropriate permission.

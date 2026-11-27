"""Join rendered PNG frames into an MP4 with Blender's built-in FFmpeg.
Usage: blender -b -P encode.py -- renders out.mp4 [fps]"""
import os, sys
import bpy
ARGS = sys.argv[sys.argv.index('--') + 1:]
HERE = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(HERE, ARGS[0] if ARGS else 'renders')
out = os.path.join(HERE, ARGS[1] if len(ARGS) > 1 else 'lantern-night.mp4')
fps = int(ARGS[2]) if len(ARGS) > 2 else 30
files = sorted(f for f in os.listdir(src) if f.endswith('.png'))
scn = bpy.context.scene
se = scn.sequence_editor_create()
strip = se.strips.new_image('frames', os.path.join(src, files[0]), 1, 1) if hasattr(se, 'strips') else se.sequences.new_image('frames', os.path.join(src, files[0]), 1, 1)
for f in files[1:]:
    strip.elements.append(f)
scn.frame_start, scn.frame_end = 1, len(files)
scn.render.fps = fps
img = bpy.data.images.load(os.path.join(src, files[0]))
scn.render.resolution_x, scn.render.resolution_y = img.size
scn.render.resolution_percentage = 100
if hasattr(scn.render.image_settings, 'media_type'):
    scn.render.image_settings.media_type = 'VIDEO'
scn.render.image_settings.file_format = 'FFMPEG'
scn.render.ffmpeg.format = 'MPEG4'
scn.render.ffmpeg.codec = 'H264'
scn.render.ffmpeg.constant_rate_factor = 'HIGH'
scn.render.filepath = out
bpy.ops.render.render(animation=True)
print('wrote', out)

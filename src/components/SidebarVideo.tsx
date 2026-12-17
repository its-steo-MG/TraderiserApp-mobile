import { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

const VIDEO = require("../../assets/images/sidebg.mp4");
const POSTER = require("../../assets/images/sidebg.jpg");

/**
 * Aspect ratio (width / height) of the header video. Read from the poster frame
 * (sidebg.jpg is a still of the same video); falls back to 16:9.
 */
function videoAspect(): number {
  try {
    const src = Image.resolveAssetSource(POSTER);
    if (src?.width && src?.height) return src.width / src.height;
  } catch {}
  return 16 / 9;
}

/**
 * Full header height, status bar included. The header takes the video's own shape
 * (width / aspect) so the video can fill it edge to edge without being zoomed or cut.
 * It only grows past that when the status bar is very tall, so the logo row still fits.
 */
export function sidebarVideoHeight(width: number, topInset = 0): number {
  const natural = width / videoAspect();
  return Math.round(Math.min(300, Math.max(natural, topInset + 110)));
}

/**
 * The sidebar's header video (sidebg.mp4): autoplay, muted, looping, no controls.
 * It fills the whole header from the very top edge (behind the status bar), so there is
 * no empty band above it. Because the header has the same shape as the video, "cover"
 * shows the full frame clearly instead of a zoomed crop.
 */
export function SidebarVideo() {
  const player = useVideoPlayer(VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  useEffect(() => {
    player.play();
  }, [player]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={POSTER} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
      />
    </View>
  );
}

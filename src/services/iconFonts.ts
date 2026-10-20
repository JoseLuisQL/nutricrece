import { Platform } from 'react-native';
// @ts-expect-error internal expo-font memory cache module
import { markLoaded } from 'expo-font/build/memory';

const ICON_FONT_FAMILIES = [
  'ionicons',
  'Ionicons',
  'feather',
  'Feather',
  'material-community',
  'MaterialCommunityIcons',
  'Material Design Icons',
  'material',
  'MaterialIcons',
  'anticon',
  'AntDesign',
  'entypo',
  'Entypo',
  'font-awesome',
  'FontAwesome',
];

const WEB_ICON_FONT_SPECS = [
  {
    families: ['ionicons', 'Ionicons'],
    localPath: '/fonts/Ionicons.ttf',
    cdnUrl:
      'https://cdn.jsdelivr.net/npm/@expo/vector-icons@15.1.1/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf',
  },
  {
    families: ['feather', 'Feather'],
    localPath: '/fonts/Feather.ttf',
    cdnUrl:
      'https://cdn.jsdelivr.net/npm/@expo/vector-icons@15.1.1/build/vendor/react-native-vector-icons/Fonts/Feather.ttf',
  },
  {
    families: ['material-community', 'MaterialCommunityIcons', 'Material Design Icons'],
    localPath: '/fonts/MaterialCommunityIcons.ttf',
    cdnUrl:
      'https://cdn.jsdelivr.net/npm/@expo/vector-icons@15.1.1/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf',
  },
];

let initialized = false;

export function installWebIconFonts(): void {
  if (initialized) return;
  initialized = true;

  if (Platform.OS !== 'web') return;

  try {
    for (const family of ICON_FONT_FAMILIES) {
      markLoaded(family);
    }
  } catch {
    // Ignore if internal cache structure differs
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const styleId = 'nutricrece-vector-icon-fonts';
  if (!document.getElementById(styleId)) {
    const cssRules = WEB_ICON_FONT_SPECS.flatMap((spec) =>
      spec.families.map(
        (family) => `
@font-face {
  font-family: "${family}";
  src: url("${spec.cdnUrl}") format("truetype"),
       url("${spec.localPath}") format("truetype");
  font-weight: normal;
  font-style: normal;
  font-display: block;
}`
      )
    ).join('\n');

    const styleEl = document.createElement('style');
    styleEl.id = styleId;
    styleEl.textContent = cssRules;
    document.head.appendChild(styleEl);
  }

  if (typeof FontFace !== 'undefined' && document.fonts) {
    for (const spec of WEB_ICON_FONT_SPECS) {
      void (async () => {
        let buffer: ArrayBuffer | null = null;

        for (const url of [spec.localPath, spec.cdnUrl]) {
          try {
            const response = await window.fetch(url, {
              credentials: url.startsWith('/') ? 'include' : 'omit',
            });
            if (response.ok) {
              const candidate = await response.arrayBuffer();
              // Valid TrueType/OpenType font headers start with 0x00010000 or 'OTTO' or 'true'
              if (candidate.byteLength > 1000) {
                const view = new DataView(candidate);
                const magic = view.getUint32(0, false);
                if (magic === 0x00010000 || magic === 0x4f54544f || magic === 0x74727565) {
                  buffer = candidate;
                  break;
                }
              }
            }
          } catch {
            // Try next URL candidate
          }
        }

        if (!buffer) return;

        for (const family of spec.families) {
          try {
            const face = new FontFace(family, buffer.slice(0), {
              style: 'normal',
              weight: 'normal',
            });
            const loadedFace = await face.load();
            document.fonts.add(loadedFace);
          } catch {
            // CSS @font-face rule remains active as fallback
          }
        }
      })();
    }
  }
}

installWebIconFonts();

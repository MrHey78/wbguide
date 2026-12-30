#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
if command -v cygpath >/dev/null 2>&1; then
  ROOT="$(cygpath -m "$ROOT")"
fi

ANDROID_DIR="$ROOT/android"
PROTOTYPE="$ROOT/prototype"
JDK="$ROOT/.toolchain/jdk/jdk-17.0.2"
SDK="$ROOT/.toolchain/android-sdk"
BUILD_TOOLS="$SDK/build-tools/35.0.0"
ANDROID_JAR="$SDK/platforms/android-35/android.jar"
MANIFEST="$ANDROID_DIR/AndroidManifest.xml"

export JAVA_HOME="$JDK"
export PATH="$JDK/bin:$PATH"

STAMP="$(date +%Y%m%d-%H%M%S)"
BUILD="$ANDROID_DIR/build/$STAMP"
DIST="$ANDROID_DIR/dist"

for required in "$ANDROID_JAR" "$BUILD_TOOLS/aapt2.exe" "$BUILD_TOOLS/zipalign.exe" \
  "$BUILD_TOOLS/lib/d8.jar" "$BUILD_TOOLS/lib/apksigner.jar" "$JDK/bin/javac.exe"; do
  if [ ! -f "$required" ]; then
    echo "缺少构建组件: $required" >&2
    exit 1
  fi
done
if ! command -v node >/dev/null 2>&1; then
  echo "缺少构建组件: node（用于计算版本号）" >&2
  exit 1
fi

mkdir -p "$BUILD/assets/www" "$BUILD/gen" "$BUILD/classes" "$BUILD/dex" "$DIST"

# 版本号：默认常规更新加第二位（X.Y -> X.(Y+1)）；
# 仅特别小的更新才用 --patch 加第三位（X.Y -> X.Y.1，X.Y.Z -> X.Y.(Z+1)）。
MODE="minor"
if [ "$#" -gt 1 ]; then
  echo "用法: bash android/build.sh [--patch]" >&2
  exit 2
fi
case "${1:-}" in
  "") ;;
  --patch) MODE="patch" ;;
  --minor) MODE="minor" ;;
  -h|--help)
    echo "用法: bash android/build.sh [--patch]"
    echo "  默认        常规更新，第二位 +1（1.5 -> 1.6；1.5.1 -> 1.6）"
    echo "  --patch     特别小的更新，第三位 +1（1.5 -> 1.5.1；1.5.1 -> 1.5.2）"
    echo "  versionCode 每次构建都 +1；第一位只手工修改。"
    exit 0
    ;;
  *)
    echo "未知参数：$1（可用 --patch；默认常规更新）" >&2
    exit 2
    ;;
esac

echo "== 0/7 追加版本号 =="
CURRENT_CODE="$(sed -n 's/.*android:versionCode="\([0-9]*\)".*/\1/p' "$MANIFEST")"
CURRENT_NAME="$(sed -n 's/.*android:versionName="\([0-9.]*\)".*/\1/p' "$MANIFEST")"
if [ -z "$CURRENT_CODE" ] || ! [[ "$CURRENT_NAME" =~ ^[0-9]+\.[0-9]+(\.[0-9]+)?$ ]]; then
  echo "无法解析版本号（versionCode=$CURRENT_CODE, versionName=$CURRENT_NAME）" >&2
  exit 1
fi
NEW_CODE=$((CURRENT_CODE + 1))
NEW_NAME="$(node "$ANDROID_DIR/next-version.cjs" "$CURRENT_NAME" "$MODE")"
sed -i -E "s/(android:versionCode=\")[0-9]+(\")/\1$NEW_CODE\2/; s/(android:versionName=\")[0-9.]+(\")/\1$NEW_NAME\2/" "$MANIFEST"
APK_NAME="wb-guide-$NEW_NAME.apk"
echo "versionCode $CURRENT_CODE → $NEW_CODE，versionName $CURRENT_NAME → $NEW_NAME"

# 页脚显示的版本号必须和 APK 一致：把新版本号回写到 data.js 的 version 字段。
DATA_JS="$PROTOTYPE/js/data.js"
if [ ! -f "$DATA_JS" ]; then
  echo "缺少内容配置文件: $DATA_JS" >&2
  exit 1
fi
sed -i -E "s/version: '[0-9.]+'/version: '$NEW_NAME'/" "$DATA_JS"
if ! grep -q "version: '$NEW_NAME'" "$DATA_JS"; then
  echo "data.js 版本号回写失败（期望 v$NEW_NAME）" >&2
  exit 1
fi
echo "页脚版本号 → v$NEW_NAME"

echo "== 1/7 同步前端资源 =="
cp "$PROTOTYPE/index.html" "$BUILD/assets/www/"
cp -r "$PROTOTYPE/css" "$BUILD/assets/www/"
cp -r "$PROTOTYPE/assets" "$BUILD/assets/www/"
# 只打包页面实际引用的脚本，避免把 data 副本 / 需求文本等暂存文件带进 APK。
mkdir -p "$BUILD/assets/www/js"
cp "$PROTOTYPE/js/data.js" "$PROTOTYPE/js/app.js" \
  "$PROTOTYPE/js/color-core.js" "$PROTOTYPE/js/version-core.js" \
  "$PROTOTYPE/js/tz-lookup.js" "$PROTOTYPE/js/time-core.js" \
  "$PROTOTYPE/js/solar-core.js" "$PROTOTYPE/js/city-lookup.js" "$PROTOTYPE/js/wheel.js" \
  "$PROTOTYPE/js/map-config.js" "$PROTOTYPE/js/light-map.js" \
  "$PROTOTYPE/js/light.js" "$BUILD/assets/www/js/"
# 开源发布的默认构建不携带任何地图 Key / 安全密钥：打包源码里的占位符 map-config.js。
# 只有本地自测时显式设置 WBGUIDE_INJECT_MAP_KEYS=1，才会读取被忽略的
# android/secrets.env 并注入本次构建产物；该产物不得公开发布。
SECRETS_ENV="$ANDROID_DIR/secrets.env"
if [ "${WBGUIDE_INJECT_MAP_KEYS:-0}" = "1" ] && [ -f "$SECRETS_ENV" ]; then
  set -a
  . "$SECRETS_ENV"
  set +a
  if [ -n "${AMAP_WEB_KEY:-}${TMAP_WEB_KEY:-}${BAIDU_WEB_AK:-}${TIANDITU_WEB_TK:-}" ]; then
    node -e '
      const fs = require("fs");
      const file = process.argv[1];
      const cfg = {
        provider: process.argv[2] || "",
        amap: { key: process.argv[3] || "", securityJsCode: process.argv[4] || "" },
        tmap: { key: process.argv[5] || "" },
        baidu: { key: process.argv[6] || "" },
        tianditu: { key: process.argv[7] || "" }
      };
      fs.writeFileSync(file, "window.WBLightMapConfig = " + JSON.stringify(cfg, null, 2) + ";\n", "utf8");
    ' "$BUILD/assets/www/js/map-config.js" \
      "${MAP_PROVIDER:-}" "${AMAP_WEB_KEY:-}" "${AMAP_SECURITY_CODE:-}" \
      "${TMAP_WEB_KEY:-}" "${BAIDU_WEB_AK:-}" "${TIANDITU_WEB_TK:-}"
    echo "已由 android/secrets.env 注入地图 Web 端 Key（源码保持不变）"
  fi
else
  echo "未注入地图 Key（默认开源构建；仅本地自测可显式设置 WBGUIDE_INJECT_MAP_KEYS=1）"
fi
if ! grep -q "footerVersion" "$BUILD/assets/www/index.html"; then
  echo "index.html 缺少页脚版本号节点" >&2
  exit 1
fi

echo "== 2/7 编译资源 =="
"$BUILD_TOOLS/aapt2.exe" compile --dir "$ANDROID_DIR/res" -o "$BUILD/res.zip"

echo "== 3/7 链接 APK（资源 + manifest） =="
"$BUILD_TOOLS/aapt2.exe" link \
  -o "$BUILD/app-unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$MANIFEST" \
  --java "$BUILD/gen" \
  "$BUILD/res.zip"

# aapt2 在 Windows 下用 -A 会把 assets 写成反斜杠路径，Android AssetManager 找不到；
# 用 jar 追加 assets，确保 zip 内是 assets/www/... 正斜杠路径。
(cd "$BUILD" && "$JDK/bin/jar.exe" uf "$BUILD/app-unsigned.apk" -C "$BUILD" assets)
if ! "$JDK/bin/jar.exe" tf "$BUILD/app-unsigned.apk" | grep -qx 'assets/www/index.html'; then
  echo "assets 路径校验失败" >&2
  exit 1
fi

echo "== 4/7 编译 Java =="
find "$BUILD/gen" -name '*.java' -print > "$BUILD/sources.txt"
printf '%s\n' "$ANDROID_DIR/src/com/mrhey/wbguide/MainActivity.java" >> "$BUILD/sources.txt"
"$JDK/bin/javac.exe" -encoding UTF-8 -source 8 -target 8 -Xlint:-options \
  -bootclasspath "$ANDROID_JAR" -d "$BUILD/classes" @"$BUILD/sources.txt"
"$JDK/bin/jar.exe" cf "$BUILD/classes.jar" -C "$BUILD/classes" .

echo "== 5/7 D8 生成 classes.dex =="
"$JDK/bin/java.exe" -cp "$BUILD_TOOLS/lib/d8.jar" com.android.tools.r8.D8 \
  --lib "$ANDROID_JAR" --min-api 24 \
  --output "$BUILD/dex" "$BUILD/classes.jar"

cp "$BUILD/app-unsigned.apk" "$BUILD/app-with-dex.apk"
"$JDK/bin/jar.exe" uf "$BUILD/app-with-dex.apk" -C "$BUILD/dex" classes.dex

echo "== 6/7 对齐并签名 =="
"$BUILD_TOOLS/zipalign.exe" -f -p 4 "$BUILD/app-with-dex.apk" "$BUILD/app-aligned.apk"

KEYSTORE="$ANDROID_DIR/keystore/debug.keystore"
mkdir -p "$ANDROID_DIR/keystore"
if [ ! -f "$KEYSTORE" ]; then
  "$JDK/bin/keytool.exe" -genkeypair -v -keystore "$KEYSTORE" \
    -storetype JKS -storepass android -alias androiddebugkey -keypass android \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US"
fi

"$JDK/bin/java.exe" -jar "$BUILD_TOOLS/lib/apksigner.jar" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:android \
  --key-pass pass:android \
  --ks-key-alias androiddebugkey \
  --out "$DIST/$APK_NAME" \
  "$BUILD/app-aligned.apk"

echo "== 7/7 验证 =="
"$JDK/bin/java.exe" -jar "$BUILD_TOOLS/lib/apksigner.jar" verify --print-certs "$DIST/$APK_NAME"
"$BUILD_TOOLS/aapt2.exe" dump badging "$DIST/$APK_NAME" | head -12

echo
echo "APK: $DIST/$APK_NAME"
ls -lh "$DIST/$APK_NAME"

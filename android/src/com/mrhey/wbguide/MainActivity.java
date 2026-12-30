package com.mrhey.wbguide;

import android.app.Activity;
import android.Manifest;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String HOME_URL = "file:///android_asset/www/index.html";
    private static final String BACKGROUND = "#F6EFE3";
    private static final int MAX_UPDATE_BODY_BYTES = 512 * 1024;
    private static final int LOCATION_PERMISSION_REQUEST = 41;

    private WebView webView;
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor(BACKGROUND));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setGeolocationEnabled(true);

        // 页面是暖色浅色主题，禁止系统强制深色化，避免颜色失真。
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            settings.setForceDark(WebSettings.FORCE_DARK_OFF);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            settings.setAlgorithmicDarkeningAllowed(false);
        }

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(
                    String origin, GeolocationPermissions.Callback callback) {
                if (hasLocationPermission()) {
                    callback.invoke(origin, true, false);
                    return;
                }
                if (pendingGeoCallback != null) {
                    pendingGeoCallback.invoke(pendingGeoOrigin, false, false);
                }
                pendingGeoOrigin = origin;
                pendingGeoCallback = callback;
                requestPermissions(
                        new String[] {
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        },
                        LOCATION_PERMISSION_REQUEST);
            }
        });
        webView.addJavascriptInterface(new ClipboardBridge(), "AndroidClipboard");
        webView.addJavascriptInterface(new UpdateBridge(), "AndroidUpdate");
        webView.loadUrl(HOME_URL);

        setContentView(webView);
    }

    private boolean hasLocationPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                        == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                        == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(
            int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != LOCATION_PERMISSION_REQUEST) {
            return;
        }
        boolean granted = hasLocationPermission();
        if (pendingGeoCallback != null) {
            pendingGeoCallback.invoke(pendingGeoOrigin, granted, false);
            pendingGeoCallback = null;
            pendingGeoOrigin = null;
        }
        if (!granted) {
            Toast.makeText(
                            this,
                            "未获得定位权限，可在「光影」中手输经纬度或使用地图选点",
                            Toast.LENGTH_SHORT)
                    .show();
        }
    }

    private class ClipboardBridge {
        @JavascriptInterface
        public void copy(final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    ClipboardManager clipboard =
                            (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    if (clipboard != null) {
                        clipboard.setPrimaryClip(ClipData.newPlainText("色温色值", text));
                    }
                    Toast.makeText(MainActivity.this, "已复制 " + text, Toast.LENGTH_SHORT).show();
                }
            });
        }
    }

    /* 更新检查：只在用户点击版本胶囊时请求 GitHub Releases API。
       网络请求放在后台线程；响应通过 window.__wbOnUpdateResult 回传页面。 */
    private class UpdateBridge {
        @JavascriptInterface
        public void checkUpdate(final String url, final int timeoutMs) {
            new Thread(new Runnable() {
                @Override
                public void run() {
                    deliverUpdateResult(fetchLatestRelease(url, timeoutMs));
                }
            }, "wb-update-check").start();
        }

        @JavascriptInterface
        public void openUrl(final String url) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    openExternalUrl(url);
                }
            });
        }
    }

    private String fetchLatestRelease(String url, int timeoutMs) {
        HttpURLConnection connection = null;
        try {
            URL target = new URL(url);
            if (!"https".equals(target.getProtocol())
                    || !"api.github.com".equals(target.getHost())) {
                return errorJson("unsupported");
            }

            int timeout = timeoutMs > 0 ? Math.min(timeoutMs, 20000) : 8000;
            connection = (HttpURLConnection) target.openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(timeout);
            connection.setReadTimeout(timeout);
            connection.setInstanceFollowRedirects(true);
            connection.setUseCaches(false);
            connection.setRequestProperty("Accept", "application/vnd.github+json");
            connection.setRequestProperty("User-Agent", "wb-guide-android");

            int status = connection.getResponseCode();
            InputStream stream =
                    status >= 200 && status < 400
                            ? connection.getInputStream()
                            : connection.getErrorStream();
            String body = "";
            if (stream != null) {
                try {
                    body = readLimited(stream, MAX_UPDATE_BODY_BYTES);
                } finally {
                    try {
                        stream.close();
                    } catch (IOException ignored) {
                        /* 忽略关闭流失败 */
                    }
                }
            }

            JSONObject result = new JSONObject();
            result.put("ok", true);
            result.put("status", status);
            result.put("body", body);
            return result.toString();
        } catch (SocketTimeoutException error) {
            return errorJson("timeout");
        } catch (Exception error) {
            return errorJson("network");
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
    }

    private static String readLimited(InputStream stream, int maxBytes)
            throws IOException {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        byte[] chunk = new byte[4096];
        int total = 0;
        int read;
        while ((read = stream.read(chunk)) != -1 && total < maxBytes) {
            int allowed = Math.min(read, maxBytes - total);
            buffer.write(chunk, 0, allowed);
            total += allowed;
        }
        return new String(buffer.toByteArray(), StandardCharsets.UTF_8);
    }

    private static String errorJson(String code) {
        try {
            JSONObject result = new JSONObject();
            result.put("ok", false);
            result.put("error", code);
            return result.toString();
        } catch (Exception ignored) {
            return "{\"ok\":false,\"error\":\"network\"}";
        }
    }

    private void deliverUpdateResult(final String payload) {
        final WebView target = webView;
        if (target == null) {
            return;
        }
        final String script =
                "window.__wbOnUpdateResult && window.__wbOnUpdateResult("
                        + JSONObject.quote(payload)
                        + ");";
        target.post(new Runnable() {
            @Override
            public void run() {
                if (webView != null) {
                    webView.evaluateJavascript(script, null);
                }
            }
        });
    }

    private void openExternalUrl(String url) {
        try {
            Uri uri = Uri.parse(url);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (!"https".equals(scheme)
                    || host == null
                    || !(host.equals("github.com") || host.endsWith(".github.com"))) {
                return;
            }
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            startActivity(intent);
        } catch (Exception error) {
            Toast.makeText(
                            this,
                            "无法打开浏览器，请手动访问 GitHub Releases",
                            Toast.LENGTH_LONG)
                    .show();
        }
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        if (webView.canGoBack()) {
            webView.goBack();
            return;
        }
        webView.evaluateJavascript(
                "(function(){return window.__wbHandleBack ? window.__wbHandleBack() : false;})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (!"true".equals(value)) {
                            MainActivity.super.onBackPressed();
                        }
                    }
                });
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}

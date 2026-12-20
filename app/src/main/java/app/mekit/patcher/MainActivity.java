// SPDX-License-Identifier: GPL-3.0-only
// Copyright (c) 2026 XYUniverse
package app.mekit.patcher;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.security.keystore.KeyProtection;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.security.KeyFactory;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.cert.Certificate;
import java.security.cert.CertificateFactory;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Arrays;
import javax.security.auth.x500.X500Principal;

/**
 * Reconstructed Java equivalent of the v1.2.1 Android wrapper.
 * The HTML/JS engine is retained from the released Patcher.
 */
public final class MainActivity extends Activity {
    private static final int PICK_INPUT = 41;
    private static final int PICK_OUTPUT = 42;
    private static final int BACKGROUND = 0xff10191d;
    private static final String INDEX = "file:///android_asset/index.html";
    private static final String OUTPUT = "Mekit-1.5.9-patched.apk";
    private static final String STORE = "AndroidKeyStore";
    private static final String KEY_ALIAS = "mekit_release_output_v1";

    private WebView web;
    private ValueCallback<Uri[]> callback;
    private FileOutputStream writer;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(BACKGROUND);
        getWindow().setNavigationBarColor(BACKGROUND);
        getWindow().getDecorView().setSystemUiVisibility(0);
        web = new WebView(this);
        web.setBackgroundColor(BACKGROUND);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        // Packaged android_asset URLs still work with regular file access off.
        // Content URIs are required by the Android Storage Access Framework.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                return !INDEX.equals(r.getUrl().toString());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w, String url) {
                return !INDEX.equals(url);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> next,
                                                        FileChooserParams params) {
                if (callback != null) callback.onReceiveValue(null);
                callback = next;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try {
                    startActivityForResult(intent, PICK_INPUT);
                } catch (RuntimeException e) {
                    callback = null;
                    next.onReceiveValue(null);
                }
                return true;
            }
        });
        web.addJavascriptInterface(this, "Native");
        setContentView(web);
        web.loadUrl(INDEX);
    }

    private File outputFile() {
        return new File(getCacheDir(), OUTPUT);
    }

    private void notifyResult(String key) {
        if (web != null) web.evaluateJavascript("window.onNativeResult(" +
                JSONObject.quote(key) + ")", null);
    }

    @JavascriptInterface public synchronized void beginOutput() throws IOException {
        if (writer != null) writer.close();
        writer = new FileOutputStream(outputFile(), false);
    }

    @JavascriptInterface public synchronized void writeOutput(String data) throws IOException {
        if (writer == null) throw new IOException("Output has not been opened");
        writer.write(Base64.decode(data, Base64.NO_WRAP));
    }

    @JavascriptInterface public synchronized void finishOutput() throws IOException {
        if (writer != null) {
            writer.close();
            writer = null;
        }
    }

    @JavascriptInterface public void exportOutput() {
        runOnUiThread(() -> {
            if (!outputFile().isFile()) {
                notifyResult("exportFailed");
                return;
            }
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/vnd.android.package-archive")
                    .putExtra(Intent.EXTRA_TITLE, OUTPUT);
            try {
                startActivityForResult(intent, PICK_OUTPUT);
            } catch (RuntimeException e) {
                notifyResult("exportFailed");
            }
        });
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_INPUT) {
            ValueCallback<Uri[]> current = callback;
            callback = null;
            if (current != null) {
                current.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            }
            return;
        }
        if (request != PICK_OUTPUT) return;
        if (result != RESULT_OK || data == null || data.getData() == null) {
            notifyResult("exportCanceled");
            return;
        }

        Uri destination = data.getData();
        // The system picker grants access only to the explicit output document.
        // Do not install anything, or delete the user's exported document.
        try (FileInputStream in = new FileInputStream(outputFile());
             OutputStream out = getContentResolver().openOutputStream(destination, "w")) {
            if (out == null) throw new IOException("Document provider returned no stream");
            byte[] buffer = new byte[64 * 1024];
            int n;
            while ((n = in.read(buffer)) != -1) {
                if (n > 0) out.write(buffer, 0, n);
            }
        } catch (Exception e) {
            notifyResult("exportFailed");
            return;
        }
        notifyResult("exported");

        String path = destination.toString();
        if ("com.android.externalstorage.documents".equals(destination.getAuthority())
                && destination.getLastPathSegment() != null) {
            path = destination.getLastPathSegment();
        }
        if (web != null) web.evaluateJavascript("window.onExportPath(" + JSONObject.quote(path) + ")", null);
        Toast.makeText(this, path, Toast.LENGTH_LONG).show();
    }

    private KeyStore loadSigningStore() throws Exception {
        KeyStore store = KeyStore.getInstance(STORE);
        store.load(null);
        return store;
    }

    private synchronized KeyStore ensureSigningStore() throws Exception {
        KeyStore store = loadSigningStore();
        if (store.containsAlias(KEY_ALIAS)) return store;
        KeyPairGenerator generator = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA, STORE);
        generator.initialize(new KeyGenParameterSpec.Builder(KEY_ALIAS,
                    KeyProperties.PURPOSE_SIGN | KeyProperties.PURPOSE_VERIFY)
                .setKeySize(2048)
                .setDigests(KeyProperties.DIGEST_SHA256)
                .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1)
                .setCertificateSubject(new X500Principal("CN=Mekit"))
                .build());
        generator.generateKeyPair();
        return loadSigningStore();
    }

    @JavascriptInterface public String getSigningCertificate() throws Exception {
        return Base64.encodeToString(ensureSigningStore().getCertificate(KEY_ALIAS).getEncoded(),
                Base64.NO_WRAP);
    }

    @JavascriptInterface public String getSigningPublicKey() throws Exception {
        return Base64.encodeToString(ensureSigningStore().getCertificate(KEY_ALIAS).getPublicKey().getEncoded(),
                Base64.NO_WRAP);
    }

    @JavascriptInterface public String signWithKeystore(String data) throws Exception {
        PrivateKey key = (PrivateKey) ensureSigningStore().getKey(KEY_ALIAS, null);
        Signature signer = Signature.getInstance("SHA256withRSA");
        signer.initSign(key);
        signer.update(Base64.decode(data, Base64.NO_WRAP));
        return Base64.encodeToString(signer.sign(), Base64.NO_WRAP);
    }

    @JavascriptInterface public String readIdentity() {
        return getSharedPreferences("mekit_signing", MODE_PRIVATE).getString("identity", null);
    }

    @JavascriptInterface public void writeIdentity(String value) throws IOException {
        if (!getSharedPreferences("mekit_signing", MODE_PRIVATE).edit().putString("identity", value).commit()) {
            throw new IOException("Could not save identity");
        }
    }

    /** Migrate an existing pre-release legacy key; never overwrite an existing key. */
    @JavascriptInterface public synchronized void importLegacyKey(String pkcs8, String cert) throws Exception {
        KeyStore store = loadSigningStore();
        if (store.containsAlias(KEY_ALIAS)) return;
        byte[] raw = Base64.decode(pkcs8, Base64.NO_WRAP);
        try {
            PrivateKey key = KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(raw));
            Certificate certificate = CertificateFactory.getInstance("X.509")
                    .generateCertificate(new ByteArrayInputStream(Base64.decode(cert, Base64.NO_WRAP)));
            store.setEntry(KEY_ALIAS, new KeyStore.PrivateKeyEntry(key, new Certificate[]{certificate}),
                    new KeyProtection.Builder(KeyProperties.PURPOSE_SIGN | KeyProperties.PURPOSE_VERIFY)
                            .setDigests(KeyProperties.DIGEST_SHA256)
                            .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1)
                            .build());
        } finally {
            Arrays.fill(raw, (byte) 0);
        }
    }

    @Override protected void onDestroy() {
        try { finishOutput(); } catch (IOException ignored) {}
        if (callback != null) {
            callback.onReceiveValue(null);
            callback = null;
        }
        if (web != null) {
            web.removeJavascriptInterface("Native");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}

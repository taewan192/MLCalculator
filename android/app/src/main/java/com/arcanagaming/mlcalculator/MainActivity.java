package com.arcanagaming.mlcalculator;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Color;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.WindowInsets;
import android.view.View;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;
public class MainActivity extends Activity {
    private WebView web;
    private FrameLayout root;
    private FrameLayout launchScreen;
    private AlertDialog updateDialog;
    private final ExecutorService updateWorker = Executors.newSingleThreadExecutor();
    private boolean resumed;
    private boolean checking;
    private boolean versionApproved;
    private boolean calculatorReady;
    private long lastAnnouncedVersion;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundResource(R.color.launch_background);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,insets)-> {
                android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets ime=insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left,bars.top,bars.right,Math.max(bars.bottom,ime.bottom));
                return insets;
            });
        }
        launchScreen = new FrameLayout(this);
        launchScreen.setBackgroundResource(R.color.launch_background);
        launchScreen.setClickable(true);
        launchScreen.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        ImageView appIcon = new ImageView(this);
        appIcon.setImageResource(R.mipmap.ic_launcher_static);
        appIcon.setScaleType(ImageView.ScaleType.FIT_CENTER);
        int iconSize = Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 136, getResources().getDisplayMetrics()));
        launchScreen.addView(appIcon, new FrameLayout.LayoutParams(iconSize, iconSize, Gravity.CENTER));
        root.addView(launchScreen, new FrameLayout.LayoutParams(-1, -1));
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::handleBack);
    }

    private void checkForUpdates() {
        if (checking) return;
        checking = true;
        versionApproved = false;
        if (updateDialog != null) {
            updateDialog.dismiss();
            updateDialog = null;
        }
        if (web != null) {
            web.setVisibility(View.GONE);
            web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        }
        launchScreen.setVisibility(View.VISIBLE);
        updateWorker.execute(() -> {
            UpdatePolicy policy;
            try {
                policy = UpdatePolicyClient.fetch();
            } catch (IOException | JSONException | IllegalArgumentException error) {
                policy = null;
            }
            UpdatePolicy received = policy;
            runOnUiThread(() -> {
                checking = false;
                if (resumed && !isFinishing() && !isDestroyed()) applyUpdatePolicy(received);
            });
        });
    }

    private void applyUpdatePolicy(UpdatePolicy policy) {
        if (policy == null) {
            updateDialog = new AlertDialog.Builder(this)
                .setTitle(R.string.update_unavailable)
                .setMessage(R.string.update_connect_to_retry)
                .setPositiveButton(R.string.update_retry, (dialog, which) -> checkForUpdates())
                .setNegativeButton(R.string.update_exit, (dialog, which) -> finish())
                .setCancelable(false)
                .show();
            return;
        }
        UpdatePolicy.Decision decision = policy.forVersion(BuildConfig.VERSION_CODE);
        if (decision == UpdatePolicy.Decision.REQUIRED) {
            updateDialog = new AlertDialog.Builder(this)
                .setTitle(R.string.update_required)
                .setMessage(R.string.update_required_message)
                .setPositiveButton(R.string.update_open_store, null)
                .setNegativeButton(R.string.update_retry, (dialog, which) -> checkForUpdates())
                .setCancelable(false)
                .create();
            updateDialog.setOnShowListener(dialog ->
                updateDialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(view -> openPlayStore()));
            updateDialog.show();
            return;
        }

        versionApproved = true;
        if (web == null) createWebView();
        web.setVisibility(View.VISIBLE);
        web.onResume();
        revealCalculatorWhenReady();
        if (decision == UpdatePolicy.Decision.AVAILABLE && lastAnnouncedVersion != policy.latest()) {
            lastAnnouncedVersion = policy.latest();
            updateDialog = new AlertDialog.Builder(this)
                .setTitle(R.string.update_available)
                .setPositiveButton(R.string.update_open_store, (dialog, which) -> openPlayStore())
                .setNegativeButton(R.string.update_later, null)
                .show();
        }
    }

    private void revealCalculatorWhenReady() {
        if (!versionApproved || !calculatorReady || web == null) return;
        launchScreen.setVisibility(View.GONE);
        web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
    }

    private void openPlayStore() {
        Uri listing = Uri.parse("https://play.google.com/store/apps/details?id=" + getPackageName());
        Intent store = new Intent(Intent.ACTION_VIEW, listing).setPackage("com.android.vending");
        try {
            startActivity(store);
        } catch (ActivityNotFoundException noStore) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, listing));
            } catch (ActivityNotFoundException noBrowser) {
                Toast.makeText(this, R.string.update_no_store, Toast.LENGTH_LONG).show();
            }
        }
    }

    // Keep the calculator WebView limited to its bundled assets. Version requests are handled natively.
    @android.annotation.SuppressLint("SetJavaScriptEnabled")
    private void createWebView() {
        calculatorReady = false;
        web=new WebView(this);
        web.setBackgroundColor(Color.rgb(242,245,250));
        web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        root.addView(web, 0, new FrameLayout.LayoutParams(-1,-1));
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        WebView.setWebContentsDebuggingEnabled(false);
        final WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                WebResourceResponse response=loader.shouldInterceptRequest(request.getUrl());
                return response!=null?response:new WebResourceResponse("text/plain","UTF-8",403,"Blocked",java.util.Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){ return !"appassets.androidplatform.net".equals(request.getUrl().getHost()); }
            @Override public void onPageFinished(WebView view, String url) {
                view.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                    @Override public void onComplete(long requestId) {
                        if (web != view) return;
                        calculatorReady = true;
                        revealCalculatorWhenReady();
                    }
                });
            }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
                launchScreen.setVisibility(View.VISIBLE);
                root.removeView(view);
                view.destroy();
                web = null;
                if (versionApproved) createWebView();
                return true;
            }
        });
        web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
    }
    private void handleBack(){ if(web != null && launchScreen.getVisibility() == View.GONE && web.canGoBack())web.goBack();else finish(); }
    @Override protected void onPause(){
        resumed = false;
        if (web != null) web.onPause();
        super.onPause();
    }
    @Override protected void onResume(){
        super.onResume();
        resumed = true;
        checkForUpdates();
    }
    @Override protected void onDestroy(){
        updateWorker.shutdownNow();
        if (updateDialog != null) updateDialog.dismiss();
        if (web != null) { root.removeView(web); web.destroy(); }
        super.onDestroy();
    }
}

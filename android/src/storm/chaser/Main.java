package storm.chaser;

import android.app.Activity;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;

/** Shows the game, which is one file inside the app. Nothing is loaded from the network. */
public class Main extends Activity {
  /* a fixed address, because the save belongs to it. Changing it would lose the progress of everybody */
  static final String HOME = "https://appassets.androidplatform.net/index.html", SPARE = "file:///android_asset/index.html";
  /* back is Esc in the game. In the main menu with nothing open there is nothing to go back to: the answer is true */
  static final String BACK = "(function(){var h=function(i){var e=document.getElementById(i);return !e||e.hidden};"
      + "if(!h('menu')&&h('sheet')&&h('big'))return true;"
      + "dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));return false})()";
  /* the picture that is open: a photo from the album, or the front page */
  static final String PICTURE = "(function(){var b=document.getElementById('big'),i=document.querySelector(b&&!b.hidden?'#big img':'#paper');return i&&i.src||''})()";
  WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    Window w = getWindow();
    w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = w.getAttributes();
      p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      w.setAttributes(p);
    }
    if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
    open();
  }

  void open() {
    web = new WebView(this);
    web.setBackgroundColor(0xff1b2628);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowContentAccess(false);
    s.setSupportZoom(false);
    s.setTextZoom(100);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(new View.OnLongClickListener() {
      @Override public boolean onLongClick(View v) {
        if (web.getHitTestResult().getType() != WebView.HitTestResult.IMAGE_TYPE) return false;
        web.evaluateJavascript(PICTURE, new ValueCallback<String>() {
          @Override public void onReceiveValue(String s) { keep(s); }
        });
        return true;
      }
    });
    web.setWebViewClient(new Client());
    setContentView(web);
    full();
    web.loadUrl(HOME);
  }

  class Client extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      String u = r.getUrl().toString();
      if (u.startsWith("file:") || u.startsWith("data:") || u.startsWith("blob:")) return null;
      if (u.equals(HOME)) try {
        return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
      } catch (IOException e) { /* falls through to the empty answer */ }
      return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
    }
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
    @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
      if (r.isForMainFrame() && r.getUrl().toString().equals(HOME)) v.loadUrl(SPARE);
    }
    /* Android may stop the page when memory runs out: start it again, the save is on the disk */
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      if (v == web) { v.destroy(); open(); }
      return true;
    }
  }

  /* press and hold on a picture puts it in the gallery. Before Android 10 that needs a permission, so there it is a screenshot */
  void keep(String s) {
    String text = "Could not save the picture"; int a = s == null ? -1 : s.indexOf("base64,");
    if (Build.VERSION.SDK_INT < 29) text = "Take a screenshot to keep this one";
    else if (a > 0) try {
      byte[] data = Base64.decode(s.substring(a + 7, s.lastIndexOf('"')), Base64.DEFAULT); boolean png = s.contains("image/png");
      ContentValues c = new ContentValues();
      c.put(MediaStore.MediaColumns.DISPLAY_NAME, "storm-" + System.currentTimeMillis() + (png ? ".png" : ".jpg"));
      c.put(MediaStore.MediaColumns.MIME_TYPE, png ? "image/png" : "image/jpeg");
      c.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Storm Chaser");
      Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, c);
      OutputStream o = getContentResolver().openOutputStream(u);
      try { o.write(data); } finally { o.close(); }
      text = "Saved to your gallery";
    } catch (Exception e) { /* the text already says so */ }
    Toast.makeText(this, text, Toast.LENGTH_SHORT).show();
  }

  void full() {
    if (Build.VERSION.SDK_INT >= 30) {
      WindowInsetsController c = getWindow().getInsetsController();
      if (c == null) return;
      c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
      c.hide(WindowInsets.Type.systemBars());
    } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) full(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); full(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  @Override public void onBackPressed() {
    web.evaluateJavascript(BACK, new ValueCallback<String>() {
      @Override public void onReceiveValue(String r) { if ("true".equals(r)) moveTaskToBack(true); }
    });
  }
}

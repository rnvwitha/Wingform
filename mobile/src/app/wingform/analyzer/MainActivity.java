package app.wingform.analyzer;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.json.JSONTokener;
import org.json.JSONException;

public final class MainActivity extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/wingform/";
    private static final String[] SHOP = {
    "https://www.flyrobo.in/a2212_1000kv_brushless_motor_for_rc_airplane",
    "https://fioparts.com/products/hobbywing-skywalker-30a-v2-fixed-wing-esc",
    "https://robokits.co.in/batteries-chargers/drone-batteries/genx-power-premium-lipo-battery/genxpower-11.1v-lipo-batteries/genx-11.1v-3s-1000mah-35c-70c-premium-lipo-lithium-polymer-battery",
    "https://rees52.com/products/sg90-9g-micro-servo-motor-180-degree-rotation",
    "https://www.vortex-rc.com/product/pine-sticks-5-pcs/",
    "https://rees52.com/products/flysky-fs-i4x-4ch-transmitter-fs-a6-receiver-2-4ghz-afhds-r-c-radio-transmitter",
    "https://aeromodellingtutor.in/products/propeller-electric-9050",
    "https://stemvolt.in/product/depron-sheet-1000mm-x-500mm-5mm/",
    "https://www.flyrobo.in/a2212_1400kv_brushless_motor_for_rc_airplane",
    "https://fioparts.com/products/gemfan-8060-8x6-glass-fiber-nylon-electric-propeller",
    "https://robokits.co.in/batteries-chargers/drone-batteries/genx-power-premium-lipo-battery/genxpower-11.1v-lipo-batteries/genx-11.1v-3s-2200mah-40c-80c-premium-lipo-lithium-polymer-battery",
    "https://www.vortex-rc.com/product/carbon-fiber-fibr-pultruded-tube-2-pcs-6mm-x-4mm-1000mm/",
    "https://www.flyrobo.in/flysky-fs-ct6b-2.4g-6ch-radio-set-system-with-rx-fs-r6b-receiver",
    "https://fioparts.com/products/hobbywing-skywalker-40a-v2-fixed-wing-esc",
    "https://www.flyrobo.in/mg90s_metal_gear_micro_servo_for_rc_model",
    "https://fioparts.com/products/cnhl-black-series-v2-1500mah-3s-130c-lipo-battery",
    "https://www.vortex-rc.com/product/5mm-epp-foam-sheets-1000x600-mm-white-30g-l/",
    "https://www.flyrobo.in/1jr-male-2-futaba-female-y-type-servo-extension-wire-30cm",
    "https://www.flyrobo.in/flysky-fs-i6-2.4g-6ch-afhds-transmitter-with-fs-ia6b-receiver-for-rc-fpv-drone",
    "https://www.flyrobo.in/imax-b3-lipo-balance-charger-for-2-3-cell-lipo-battery",
    "https://www.flyrobo.in/11.1v-2200mah-35c-3s1p-bonka-lipo-battery-bonka-high-capacity-lipo-battery",
    "https://www.flyrobo.in/SimonK_30A_2-3S_Brushless_ESC_For_RC",
    "https://www.flyrobo.in/nippo-gold-aa-battery-3dg",
    "https://www.vortex-rc.com/product/3mm-aeroply-sheets/"
};
    private WebView screen, paper;
    private boolean gone, retried, ready;
    private byte[] document() throws IOException {
        try (InputStream in = getAssets().open("index.html"); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[16384];
            for (int n; (n = in.read(chunk)) != -1;) out.write(chunk, 0, n);
            return out.toByteArray();
        }
    }
    private static android.webkit.WebResourceResponse plainPage(byte[] data){
        return response("text/plain",data);
    }
    private static android.webkit.WebResourceResponse response(String mime,byte[] data){
        java.util.Map<String,String> headers=new java.util.HashMap<>();
        headers.put("Cache-Control","no-store");
        headers.put("X-Content-Type-Options","nosniff");
        return new android.webkit.WebResourceResponse(mime,"UTF-8",data!=null?200:503,
                data!=null?"OK":"Unavailable",headers,new java.io.ByteArrayInputStream(data==null?new byte[0]:data));
    }
    private static android.webkit.WebResourceResponse catalogPage(String url){
        javax.net.ssl.HttpsURLConnection conn=null;
        try{
            conn=(javax.net.ssl.HttpsURLConnection)new java.net.URL(url).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(7000);
            conn.setReadTimeout(9500);
            conn.setUseCaches(false);
            conn.setRequestProperty("User-Agent","Wingform/1.7 (RC price lookup)");
            conn.setRequestProperty("Cache-Control","no-cache");
            if(conn.getResponseCode()!=200)return plainPage(null);
            long stop=android.os.SystemClock.elapsedRealtime()+14000;
            try(InputStream in=conn.getInputStream(); ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] bytes=new byte[16384];
                for(int read;(read=in.read(bytes))!=-1;){
                    if(out.size()+read>3000000||android.os.SystemClock.elapsedRealtime()>stop)return plainPage(null);
                    out.write(bytes,0,read);
                }
                return plainPage(out.toByteArray());
            }
        }catch(Exception ignored){return plainPage(null);}
        finally{if(conn!=null)conn.disconnect();}
    }

    // Never route a failed subresource (including a price request) to the startup UI.
    private void startupError(WebView view) {
        if(gone || ready || view!=screen)return;
        if(!retried){
            retried=true;
            view.post(()->{
                if(gone || ready || screen!=view)return;
                try{
                    String html=new String(document(),StandardCharsets.UTF_8);
                    view.loadDataWithBaseURL(HOME,html,"text/html","UTF-8",HOME);
                }catch(IOException error){startupError(view);}
            });
            return;
        }
        if(isFinishing()||isDestroyed())return;
        ready=true; // Suppress duplicate callbacks for the same failed load.
        new AlertDialog.Builder(this).setTitle("Wingform could not start")
            .setMessage("The calculator is stored on this phone. Try again or check for an Android System WebView update. Your saved designs have not been cleared.")
            .setPositiveButton("Try again",(dialog,button)->recreate())
            .setNegativeButton("Close",(dialog,button)->finish()).setCancelable(false).show();
    }
    private WebView offlineView(boolean interactive) {
        WebView v = new WebView(this);
        WebSettings s = v.getSettings();
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(!interactive);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setJavaScriptEnabled(interactive);
        s.setDomStorageEnabled(interactive);
        s.setSupportZoom(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        v.setOverScrollMode(View.OVER_SCROLL_NEVER);
        v.setBackgroundColor(Color.rgb(245,247,251));
        return v;
    }
    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);
        if (Build.VERSION.SDK_INT >= 30) fitBars(root);
        screen = offlineView(true);
        root.addView(screen,new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        screen.setWebChromeClient(new WebChromeClient());
        screen.setWebViewClient(new WebViewClient() {
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req){
                String url=req.getUrl().toString();
                // Fonts, icons and the fallback inline page use WebView's data handler.
                if(url.startsWith("data:"))return null;
                if("GET".equals(req.getMethod()) && HOME.equals(url)){
                    try{return response("text/html",document());}
                    catch(IOException missing){return plainPage(null);}
                }
                if("GET".equals(req.getMethod()) && !req.isForMainFrame()){
                    for(int i=0;i<SHOP.length;i++){
                        if(url.equals(HOME+"price/"+i))return catalogPage(SHOP[i]);
                    }
                }
                return plainPage(null);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error){
                if(request.isForMainFrame())startupError(view);
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, android.webkit.WebResourceResponse error){
                if(request.isForMainFrame())startupError(view);
            }
            @Override public void onPageFinished(WebView view,String url){
                if(!gone && !ready && HOME.equals(url)){
                    view.evaluateJavascript("typeof window.wingformBack==='function'",result->{
                        if(!gone && "true".equals(result))ready=true;
                    });
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                if (!req.isForMainFrame()) return true;
                Uri url=req.getUrl();
                if(HOME.equals(url.toString()))return false;
                String host=url.getHost();
                if ("wingform://print/".equals(url.toString())) {
                    printReport();
                } else if ("https".equals(url.getScheme()) && req.hasGesture() &&
                    ("www1.grc.nasa.gov".equals(host) || "www.flitetest.com".equals(host)
                    || "www.theampeer.org".equals(host) || "mar-c.org".equals(host)
                    || "rees52.com".equals(host) || "stemvolt.in".equals(host) || "aeromodellingtutor.in".equals(host)
                    || "indianrobostore.com".equals(host)
                    || "en.rcsunnysky.com".equals(host)
                    || "www.flyrobo.in".equals(host)
                    || "robokits.co.in".equals(host)
                    || "robu.in".equals(host)
                    || "fioparts.com".equals(host)
                    || "www.hobbywing.com".equals(host)
                    || "tanishrc.in".equals(host)
                    || "www.vortex-rc.com".equals(host)
                    || "www.uavmarketplace.in".equals(host))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,url).addCategory(Intent.CATEGORY_BROWSABLE)); }
                    catch (ActivityNotFoundException e) { message("No browser is available for this reference."); }
                }
                return true;
            }
        });
        // The initial GET is served by the app. No DNS or retailer is needed.
        screen.loadUrl(HOME);
        if(Build.VERSION.SDK_INT>=33) installBackHandler();
    }
    @android.annotation.TargetApi(30)
    private void fitBars(FrameLayout root){
        getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener((view, insets)->{
            android.graphics.Insets padding = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(padding.left,padding.top,padding.right,padding.bottom);
            return WindowInsets.CONSUMED;
        });
    }
    @android.annotation.TargetApi(33)
    private void installBackHandler(){
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::backAction);
    }
    @Override public void onBackPressed() { backAction(); }
    private void backAction(){
        if (screen == null) { finish();return; }
        screen.evaluateJavascript("typeof window.wingformBack==='function' && window.wingformBack()", value->{
            if(!gone && !"true".equals(value)) moveTaskToBack(true);
        });
    }
    private void message(String text) { Toast.makeText(this,text,Toast.LENGTH_LONG).show(); }
    private void printReport() {
        screen.evaluateJavascript("window.wingformPaper()", value->{
            if(gone)return;
            try{
                Object parsed=new JSONTokener(value).nextValue();
                if(!(parsed instanceof String)) {message("Open the flight report and try again."); return;}
                if(paper!=null)paper.destroy();
                paper=offlineView(false);
                paper.setWebViewClient(new WebViewClient() {
                    private boolean requested;
                    @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {return true;}
                    @Override public void onPageFinished(WebView v, String u) {
                        if(gone || requested || v!=paper)return;
                        requested=true;
                        PrintManager manager=(PrintManager)getSystemService(PRINT_SERVICE);
                        if(manager==null){message("Printing is unavailable on this device.");return;}
                        try {
                            String title="Wingform Flight Report";
                            manager.print(title,v.createPrintDocumentAdapter(title),
                                new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                        } catch(RuntimeException e) {message("Unable to start the system print service.");}
                    }
                });
                paper.loadDataWithBaseURL(HOME+"report/",(String)parsed,"text/html","UTF-8",null);
            }catch(JSONException | RuntimeException e) { message("Unable to prepare the report.");}
        });
    }
    @Override protected void onDestroy(){
        gone=true;
        if(paper!=null)paper.destroy();
        if(screen!=null){((FrameLayout)screen.getParent()).removeView(screen);screen.destroy();}
        super.onDestroy();
    }
}

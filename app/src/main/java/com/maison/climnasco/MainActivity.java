package com.maison.climnasco;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.hardware.ConsumerIrManager;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

/** Écran unique : l'interface (assets/index.html) + le pont vers l'émetteur infrarouge. */
public class MainActivity extends Activity {
    private WebView web;
    private ConsumerIrManager ir;
    private Vibrator vibrator;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        ir = (ConsumerIrManager) getSystemService(Context.CONSUMER_IR_SERVICE);
        vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        getWindow().setStatusBarColor(Color.parseColor("#0b1220"));
        getWindow().setNavigationBarColor(Color.parseColor("#0b1220"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0b1220"));
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        web.addJavascriptInterface(new IrBridge(), "Android");
        web.loadUrl("file:///android_asset/index.html");
        setContentView(web);
    }

    /** Fonctions appelées depuis le JavaScript de l'interface. */
    public class IrBridge {
        @JavascriptInterface
        public boolean hasIr() {
            return ir != null && ir.hasIrEmitter();
        }

        @JavascriptInterface
        public boolean transmit(int frequency, String csvPattern) {
            if (!hasIr()) return false;
            try {
                String[] parts = csvPattern.split(",");
                int[] pattern = new int[parts.length];
                for (int i = 0; i < parts.length; i++) pattern[i] = Integer.parseInt(parts[i].trim());
                synchronized (this) {
                    ir.transmit(frequency, pattern);
                }
                vibrate();
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        private void vibrate() {
            if (vibrator == null || !vibrator.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= 26) {
                vibrator.vibrate(VibrationEffect.createOneShot(25, VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                vibrator.vibrate(25);
            }
        }
    }
}

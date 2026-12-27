package io.github.atlasfour.skiatlas;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RegistratorePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Indietro ripercorre schede e viste; dalla prima manda l'app in secondo piano senza chiuderla.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().getWebView().evaluateJavascript("!!(window.skiIndietro && skiIndietro())", fatto -> {
                    if (!"true".equals(fatto)) moveTaskToBack(true);
                });
            }
        });
    }
}

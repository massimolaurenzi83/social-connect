package io.github.massimolaurenzi83.socialconnect;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override protected void onCreate(Bundle stato) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(AvvisiPlugin.class);
        super.onCreate(stato);
        EdgeToEdge.enable(this);
    }
}

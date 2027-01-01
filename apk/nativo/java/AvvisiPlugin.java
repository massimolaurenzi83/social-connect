package io.github.massimolaurenzi83.socialconnect;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONObject;

/** Ponte tra le impostazioni dell'app e il controllo in background. */
@CapacitorPlugin(name = "Avvisi", permissions = @Permission(alias = "avvisi", strings = { Manifest.permission.POST_NOTIFICATIONS }))
public class AvvisiPlugin extends Plugin {
    @Override public void load() { apri(getActivity().getIntent()); }
    @Override protected void handleOnNewIntent(Intent i) { super.handleOnNewIntent(i); apri(i); }

    private void apri(Intent i) {
        String storia = i == null ? null : i.getStringExtra(ControlloAvvisi.STORIA);
        if (storia == null) return;
        i.removeExtra(ControlloAvvisi.STORIA);
        notifyListeners("aperta", new JSObject().put("storia", storia), true);
    }

    @PluginMethod public void imposta(PluginCall call) {
        try {
            String nuove = call.getString("preferenze", "{}");
            int modo = ControlloAvvisi.scelte(nuove).modo, prima = ControlloAvvisi.scelte(ControlloAvvisi.memoria(getContext()).getString("preferenze", "{}")).modo;
            var m = ControlloAvvisi.memoria(getContext()).edit().putString("preferenze", nuove);
            if (modo != prima) m.putString("stato", new JSONObject().toString());
            m.apply();
            ControlloAvvisi.programma(getContext(), modo);
            call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod public void permesso(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && getPermissionState("avvisi") != PermissionState.GRANTED) requestPermissionForAlias("avvisi", call, "risposta");
        else risposta(call);
    }
    @PermissionCallback private void risposta(PluginCall call) { call.resolve(new JSObject().put("concesso", NotificationManagerCompat.from(getContext()).areNotificationsEnabled())); }
}

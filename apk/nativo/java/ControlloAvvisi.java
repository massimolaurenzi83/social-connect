package io.github.massimolaurenzi83.socialconnect;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.Log;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Ogni 15 minuti circa legge l'elenco delle notizie recenti e decide sul telefono se avvisare. */
public class ControlloAvvisi extends Worker {
    static final String NOME = "avvisi", STORIA = "storia", CANALE = "notizie";
    private static final int VERSIONE = 1, PESO_MASSIMO = 200_000;
    private static final String[] BASI = { "https://massimolaurenzi83.github.io/social-connect/dati/", "https://raw.githubusercontent.com/massimolaurenzi83/social-connect/dati/dati/" };

    public ControlloAvvisi(@NonNull Context c, @NonNull WorkerParameters p) { super(c, p); }

    static SharedPreferences memoria(Context c) { return c.getSharedPreferences(NOME, Context.MODE_PRIVATE); }

    static void programma(Context c, int modo) {
        WorkManager w = WorkManager.getInstance(c);
        if (modo == Regole.NESSUNA) { w.cancelUniqueWork(NOME); return; }
        Constraints rete = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
        w.enqueueUniquePeriodicWork(NOME, ExistingPeriodicWorkPolicy.KEEP, new PeriodicWorkRequest.Builder(ControlloAvvisi.class, 15, TimeUnit.MINUTES).setConstraints(rete).build());
    }

    @NonNull @Override public Result doWork() {
        Context c = getApplicationContext();
        try {
            SharedPreferences m = memoria(c);
            Regole.Scelte scelte = scelte(m.getString("preferenze", "{}"));
            if (scelte.modo == Regole.NESSUNA) return Result.success();
            Regole.Stato stato = stato(m.getString("stato", "{}"));
            List<Regole.Avviso> avvisi = Regole.decidi(storie(), scelte, stato, ZonedDateTime.now());
            for (Regole.Avviso a : avvisi) mostra(c, a);
            m.edit().putString("stato", testo(stato)).apply();
            Log.i("Avvisi", "controllo fatto, avvisi: " + avvisi.size());
        } catch (Exception e) {
            Log.w("Avvisi", "controllo non riuscito: " + e.getMessage());
        }
        return Result.success(); // si riprova al prossimo giro
    }

    private static List<Regole.Storia> storie() throws Exception {
        Exception ultimo = null;
        for (String base : BASI) {
            try {
                JSONObject j = new JSONObject(scarica(base + "avvisi.json"));
                List<Regole.Storia> l = new ArrayList<>();
                if (j.getInt("versione") > VERSIONE) return l;
                JSONArray s = j.getJSONArray("storie");
                for (int i = 0; i < s.length(); i++) { JSONArray x = s.getJSONArray(i); l.add(new Regole.Storia(x.getString(0), x.getString(1), x.getString(2), x.getInt(3), x.getLong(4))); }
                return l;
            } catch (Exception e) { ultimo = e; }
        }
        throw ultimo;
    }
    private static String scarica(String indirizzo) throws Exception {
        HttpURLConnection r = (HttpURLConnection) new URL(indirizzo).openConnection();
        r.setConnectTimeout(10_000); r.setReadTimeout(15_000); r.setRequestProperty("Cache-Control", "no-cache");
        try (InputStream in = r.getInputStream()) {
            if (r.getResponseCode() != 200) throw new Exception("risposta " + r.getResponseCode());
            ByteArrayOutputStream out = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n;
            while ((n = in.read(b)) > 0) { out.write(b, 0, n); if (out.size() > PESO_MASSIMO) throw new Exception("file troppo grande"); }
            return out.toString("UTF-8");
        } finally { r.disconnect(); }
    }

    static Regole.Scelte scelte(String json) throws JSONException {
        JSONObject j = new JSONObject(json); Regole.Scelte c = new Regole.Scelte();
        c.modo = j.optInt("scelta", 0); c.riservate = j.optBoolean("riservate", false);
        JSONArray s = j.optJSONArray("seguiti"), p = j.optJSONArray("parole");
        if (s != null) { c.seguiti = new HashSet<>(); for (int i = 0; i < s.length(); i++) c.seguiti.add(s.getString(i)); }
        if (p != null) for (int i = 0; i < p.length(); i++) c.parole.add(p.getString(i));
        return c;
    }
    private static Regole.Stato stato(String json) throws JSONException {
        JSONObject j = new JSONObject(json); Regole.Stato s = new Regole.Stato();
        s.giorno = j.optString("giorno", ""); s.riepilogo = j.optString("riepilogo", ""); s.oggi = j.optInt("oggi", 0); s.pronto = j.optBoolean("pronto", false);
        JSONArray a = j.optJSONArray("avvisate"); if (a != null) for (int i = 0; i < a.length(); i++) s.avvisate.add(a.getString(i));
        return s;
    }
    private static String testo(Regole.Stato s) throws JSONException {
        return new JSONObject().put("giorno", s.giorno).put("riepilogo", s.riepilogo).put("oggi", s.oggi).put("pronto", s.pronto).put("avvisate", new JSONArray(s.avvisate)).toString();
    }

    private static void mostra(Context c, Regole.Avviso a) {
        NotificationManagerCompat n = NotificationManagerCompat.from(c);
        if (!n.areNotificationsEnabled()) return;
        c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CANALE, c.getString(R.string.canale_notizie), NotificationManager.IMPORTANCE_DEFAULT));
        int id = a.storia == null ? 1 : a.storia.hashCode();
        Intent apri = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (a.storia != null) apri.putExtra(STORIA, a.storia);
        PendingIntent tocco = PendingIntent.getActivity(c, id, apri, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            n.notify(id, new NotificationCompat.Builder(c, CANALE).setSmallIcon(R.drawable.ic_avviso).setColor(0xFF3A4BFF).setContentTitle(a.titolo).setContentText(a.testo.replace('\n', ' '))
                .setStyle(new NotificationCompat.BigTextStyle().bigText(a.testo)).setContentIntent(tocco).setAutoCancel(true).build());
        } catch (SecurityException e) { Log.w("Avvisi", "permesso tolto"); }
    }
}

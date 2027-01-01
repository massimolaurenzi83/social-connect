package io.github.massimolaurenzi83.socialconnect;

import java.text.Normalizer;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** Decide quali avvisi mostrare. Nessuna dipendenza da Android, così si prova da sola. */
final class Regole {
    static final int NESSUNA = 0, RIEPILOGO = 1, SUBITO = 2;
    private static final int AL_GIORNO = 5, PER_VOLTA = 2, FONTI = 3, RICORDATE = 600;

    static final class Storia {
        final String id, titolo, sotto; final int fonti; final long minuto;
        Storia(String id, String titolo, String sotto, int fonti, long minuto) { this.id = id; this.titolo = titolo; this.sotto = sotto; this.fonti = fonti; this.minuto = minuto; }
    }
    static final class Scelte {
        int modo = NESSUNA; Set<String> seguiti; List<String> parole = new ArrayList<>(); boolean riservate;
    }
    static final class Stato {
        final LinkedHashSet<String> avvisate = new LinkedHashSet<>(); String giorno = "", riepilogo = ""; int oggi; boolean pronto;
    }
    static final class Avviso {
        final String titolo, testo, storia;
        Avviso(String titolo, String testo, String storia) { this.titolo = titolo; this.testo = testo; this.storia = storia; }
    }

    static String piatto(String t) { return Normalizer.normalize(t, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ITALIAN); }

    static boolean contiene(String testo, String parola) {
        String p = piatto(parola).trim();
        if (p.isEmpty()) return false;
        String cerca = java.util.Arrays.stream(p.split("\\s+")).map(Pattern::quote).collect(Collectors.joining("\\s+"));
        return Pattern.compile("(?<![\\p{L}\\p{N}])" + cerca + "(?![\\p{L}\\p{N}])").matcher(piatto(testo)).find();
    }
    private static boolean seguita(Storia s, Scelte c) { return c.seguiti == null || c.seguiti.contains(s.sotto); }
    private static boolean conParola(Storia s, Scelte c) { return c.parole.stream().anyMatch(p -> contiene(s.titolo, p)); }

    static List<Avviso> decidi(List<Storia> storie, Scelte scelte, Stato stato, ZonedDateTime ora) {
        List<Avviso> esito = new ArrayList<>();
        if (scelte.modo == NESSUNA) return esito;
        String giorno = ora.toLocalDate().toString();
        if (!giorno.equals(stato.giorno)) { stato.giorno = giorno; stato.oggi = 0; }
        long adesso = ora.toEpochSecond() / 60;
        Comparator<Storia> piuForti = Comparator.comparingInt((Storia s) -> -s.fonti).thenComparingLong(s -> -s.minuto);

        if (scelte.modo == RIEPILOGO) {
            int h = ora.getHour();
            String fascia = h >= 8 && h < 11 ? "mattina" : h >= 19 && h < 22 ? "sera" : null;
            if (fascia == null || stato.riepilogo.equals(giorno + fascia)) return esito;
            List<Storia> prime = storie.stream().filter(s -> adesso - s.minuto <= 14 * 60 && !stato.avvisate.contains(s.id) && (seguita(s, scelte) || conParola(s, scelte))).sorted(piuForti).limit(3).collect(Collectors.toList());
            if (prime.isEmpty()) return esito;
            stato.riepilogo = giorno + fascia;
            prime.forEach(s -> ricorda(stato, s));
            String titolo = fascia.equals("mattina") ? "Le storie di stamattina" : "Le storie di stasera";
            esito.add(scelte.riservate ? new Avviso("Social Connect", "Il tuo riepilogo è pronto.", null)
                : new Avviso(titolo, prime.stream().map(s -> "• " + s.titolo).collect(Collectors.joining("\n")), prime.size() == 1 ? prime.get(0).id : null));
            return esito;
        }

        List<Storia> adatte = storie.stream().filter(s -> adesso - s.minuto <= 6 * 60 && !stato.avvisate.contains(s.id) && (conParola(s, scelte) || (s.fonti >= FONTI && seguita(s, scelte))))
            .sorted(Comparator.comparing((Storia s) -> !conParola(s, scelte)).thenComparing(piuForti)).collect(Collectors.toList());
        // Appena scelto "Subito": quello che c'è già non si annuncia.
        if (!stato.pronto) { adatte.forEach(s -> ricorda(stato, s)); stato.pronto = true; return esito; }
        int h = ora.getHour();
        if (h >= 22 || h < 7) return esito;
        for (Storia s : adatte) {
            if (stato.oggi >= AL_GIORNO || esito.size() >= PER_VOLTA) break;
            ricorda(stato, s); stato.oggi++;
            esito.add(scelte.riservate ? new Avviso("Social Connect", "C'è una novità che ti interessa.", s.id)
                : new Avviso(s.fonti >= FONTI ? "Ne parlano in " + s.fonti : "Una parola che segui", s.titolo, s.id));
        }
        return esito;
    }

    private static void ricorda(Stato stato, Storia s) {
        stato.avvisate.add(s.id);
        while (stato.avvisate.size() > RICORDATE) stato.avvisate.remove(stato.avvisate.iterator().next());
    }
    private Regole() { }
}

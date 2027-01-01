package io.github.massimolaurenzi83.socialconnect;

import static org.junit.Assert.*;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import org.junit.Test;

public class RegoleTest {
    private static ZonedDateTime alle(int giorno, int ora, int minuto) { return ZonedDateTime.of(2027, 1, giorno, ora, minuto, 0, 0, ZoneId.of("Europe/Rome")); }
    private static Regole.Storia s(String id, String titolo, String sotto, int fonti, ZonedDateTime quando) { return new Regole.Storia(id, titolo, sotto, fonti, quando.toEpochSecond() / 60); }
    private static Regole.Scelte scelte(int modo, String... parole) { Regole.Scelte c = new Regole.Scelte(); c.modo = modo; c.parole.addAll(Arrays.asList(parole)); return c; }
    private static Regole.Stato pronto() { Regole.Stato x = new Regole.Stato(); x.pronto = true; return x; }

    @Test public void nessunaNonAvvisaMai() {
        assertTrue(Regole.decidi(List.of(s("a", "Roma", "calcio", 9, alle(2, 9, 0))), scelte(0, "Roma"), pronto(), alle(2, 9, 5)).isEmpty());
    }
    @Test public void riepilogoUnaVoltaPerFasciaConTreStorie() {
        List<Regole.Storia> l = List.of(s("a", "Uno", "mondo", 1, alle(2, 7, 0)), s("b", "Due", "mondo", 5, alle(2, 6, 0)), s("c", "Tre", "mondo", 3, alle(2, 6, 0)), s("d", "Quattro", "mondo", 2, alle(2, 6, 0)), s("v", "Vecchia", "mondo", 9, alle(1, 10, 0)));
        Regole.Stato st = new Regole.Stato(); Regole.Scelte c = scelte(1);
        assertTrue(Regole.decidi(l, c, st, alle(2, 7, 45)).isEmpty());
        List<Regole.Avviso> r = Regole.decidi(l, c, st, alle(2, 8, 10));
        assertEquals(1, r.size()); assertEquals("• Due\n• Tre\n• Quattro", r.get(0).testo); assertEquals("Le storie di stamattina", r.get(0).titolo);
        assertTrue(Regole.decidi(l, c, st, alle(2, 8, 25)).isEmpty());
        assertEquals("• Uno", Regole.decidi(l, c, st, alle(2, 19, 5)).get(0).testo);
    }
    @Test public void riepilogoSoloDegliArgomentiSeguiti() {
        Regole.Scelte c = scelte(1); c.seguiti = new HashSet<>(List.of("tennis"));
        assertEquals("• Sì", Regole.decidi(List.of(s("a", "No", "mondo", 9, alle(2, 7, 0)), s("b", "Sì", "tennis", 1, alle(2, 7, 0))), c, new Regole.Stato(), alle(2, 8, 0)).get(0).testo);
    }
    @Test public void subitoNonAnnunciaQuelloCheCeraGia() {
        Regole.Stato st = new Regole.Stato(); List<Regole.Storia> l = new ArrayList<>(List.of(s("a", "Uno", "mondo", 4, alle(2, 9, 0)), s("b", "Due", "mondo", 1, alle(2, 9, 0))));
        assertTrue(Regole.decidi(l, scelte(2), st, alle(2, 9, 10)).isEmpty());
        assertTrue(Regole.decidi(l, scelte(2), st, alle(2, 9, 25)).isEmpty());
        l.set(1, s("b", "Due", "mondo", 3, alle(2, 9, 0)));
        List<Regole.Avviso> r = Regole.decidi(l, scelte(2), st, alle(2, 9, 40));
        assertEquals(1, r.size()); assertEquals("b", r.get(0).storia); assertEquals("Ne parlano in 3", r.get(0).titolo);
        assertTrue(Regole.decidi(l, scelte(2), st, alle(2, 9, 55)).isEmpty());
    }
    @Test public void subitoMassimoCinqueAlGiornoEMaiDiNotte() {
        List<Regole.Storia> l = new ArrayList<>(); for (int i = 0; i < 20; i++) l.add(s("s" + i, "Storia " + i, "mondo", 3, alle(2, 21, 0)));
        Regole.Stato st = pronto(); int n = 0;
        for (int m = 0; m < 60; m += 10) n += Regole.decidi(l, scelte(2), st, alle(2, 21, m)).size();
        assertEquals(5, n);
        assertTrue(Regole.decidi(l, scelte(2), pronto(), alle(2, 22, 0)).isEmpty());
        assertTrue(Regole.decidi(l, scelte(2), pronto(), alle(3, 2, 0)).isEmpty());
        assertEquals(2, Regole.decidi(List.of(s("x", "X", "mondo", 3, alle(3, 6, 0)), s("y", "Y", "mondo", 3, alle(3, 6, 0))), scelte(2), st, alle(3, 7, 0)).size());
    }
    @Test public void paroleSeguiteAncheConUnaFonteEFuoriDagliArgomenti() {
        Regole.Scelte c = scelte(2, "as roma"); c.seguiti = new HashSet<>();
        List<Regole.Avviso> r = Regole.decidi(List.of(s("a", "L'AS Roma vince", "calcio", 1, alle(2, 9, 0)), s("b", "Un romanzo", "libri", 9, alle(2, 9, 0))), c, pronto(), alle(2, 9, 5));
        assertEquals(1, r.size()); assertEquals("a", r.get(0).storia); assertEquals("Una parola che segui", r.get(0).titolo);
        assertTrue(Regole.contiene("Città in festa", "citta")); assertFalse(Regole.contiene("Il romanzo", "roma")); assertFalse(Regole.contiene("Ciao", " "));
    }
    @Test public void conIlBloccoIlTitoloNonCompare() {
        Regole.Scelte c = scelte(2); c.riservate = true; Regole.Storia x = s("a", "Segreto", "mondo", 4, alle(2, 8, 0));
        Regole.Avviso a = Regole.decidi(List.of(x), c, pronto(), alle(2, 9, 5)).get(0); assertFalse((a.titolo + a.testo).contains("Segreto")); assertEquals("a", a.storia);
        c.modo = 1; a = Regole.decidi(List.of(x), c, new Regole.Stato(), alle(2, 9, 5)).get(0); assertFalse((a.titolo + a.testo).contains("Segreto"));
    }
}

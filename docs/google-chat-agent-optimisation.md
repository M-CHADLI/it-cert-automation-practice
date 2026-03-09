# Optimiser un agent Apps Script + Vertex AI pour gros volumes (BigQuery -> résumé -> Google Chat)

## TL;DR (recommandation)

Pour traiter **des milliers de lignes** avec un agent "léger", la meilleure stratégie est:

1. **Faire les calculs dans BigQuery** (agrégations, ratios, top anomalies, deltas).
2. Envoyer au modèle uniquement un **payload compact JSON** (quelques KB, pas 10 000 lignes brutes).
3. Utiliser un modèle rapide/coût bas (ex: `gemini-2.0-flash-001` ou équivalent "flash-lite" selon disponibilité projet).
4. Garder le prompt strict et court, sortie structurée en 5 lignes.

En pratique, il vaut mieux **3 requêtes déjà résumées** que **10 000 lignes brutes** passées au LLM.

---

## Pourquoi ne pas envoyer 10 000 lignes brutes au LLM ?

- Latence plus élevée.
- Coût plus élevé (tokens d'entrée).
- Risque de troncature / dépassement de taille.
- Résultats moins stables (le modèle passe du temps à "compter" au lieu d'analyser).

Un LLM est excellent pour **interpréter** et **prioriser** des signaux, pas pour faire un ETL massif.

---

## Architecture cible (robuste)

### Étape 1 — BigQuery calcule

Créer des requêtes qui renvoient déjà:

- KPI globaux (vues, conversion, demande, variation N/N-1)
- top hausses / top baisses
- anomalies détectées par règles simples (ex: conversion ↓ et trafic ↑)

### Étape 2 — Payload compressé

Construire un objet JSON compact, par exemple:

```json
{
  "analysis_date": "2026-01-01",
  "kpi": {"views": 123456, "orders": 4567, "revenue": 987654},
  "deltas": {"views_pct": -4.2, "orders_pct": 1.8, "revenue_pct": -0.9},
  "top_alerts": [
    {"rayon": "Droguerie", "views_pct": 25.1, "conv_pct": -9.8, "revenue_pct": -4.2}
  ]
}
```

### Étape 3 — LLM résume

Prompt court, température 0, format fixe (5 lignes).

### Étape 4 — Envoi Google Chat

Publier directement le texte final.

---

## Réponse à ta question "3 requêtes résumées vs 10 000 lignes"

### Option A — 3 requêtes résumées (recommandée)

- ✅ Plus fiable
- ✅ Plus rapide
- ✅ Moins chère
- ✅ Plus facile à maintenir

### Option B — 10 000 lignes au modèle

- ⚠️ Possible seulement avec pipeline de découpage/chunking + synthèse intermédiaire
- ⚠️ Plus complexe
- ⚠️ Coût/latence supérieurs

**Conclusion:** prends Option A par défaut.

---

## Ajustements concrets sur ton script actuel

1. **Bug à corriger**: `rayonQuery` est appelé mais non défini.
2. Ajouter un plafond de lignes lues côté BigQuery (`maxRows`) et une pagination si besoin.
3. Réduire la taille max du payload prompt (objectif < 20k chars, pas 50k si possible).
4. Calculer les pourcentages et anomalies en SQL plutôt que dans le prompt.
5. Ajouter un mode "fallback":
   - si payload > limite: garder top N anomalies + KPI globaux seulement.
6. Externaliser secrets (`webhookUrl`) dans PropertiesService au lieu du code.

---

## Patron minimal de prompt (plus léger)

```text
Rôle: analyste e-commerce.
Contrainte: réponds strictement en 5 lignes:
TITLE:
STATUS: <ok|warning|alert>
SUMMARY:
ANOMALIES: <a> | <b> | <c>
RECOMMENDATION:

Règles: pas de markdown, pas de texte hors format, concret, orienté action.
Données JSON: <payload_compact>
```

---

## Quand utiliser un "vrai" agent multi-étapes ?

Seulement si tu dois:

- explorer dynamiquement plusieurs sources,
- déclencher des requêtes conditionnelles,
- faire des itérations d'investigation.

Sinon, pour ton besoin quotidien (KPI + anomalies + recommandation), un **workflow déterministe + 1 appel modèle** est plus simple et plus robuste.

---

## Checklist opérationnelle

- [ ] Pré-agrégation SQL validée avec métier
- [ ] Payload JSON compact (<20k chars)
- [ ] Prompt versionné
- [ ] Timeout et retries sur Vertex + Chat
- [ ] Logs d'exécution (run_id, step, status, prompt_chars, finish_reason)
- [ ] Secrets hors code


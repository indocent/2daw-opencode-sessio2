# Prompts dels exercicis

Cada exercici indica l'agent amb qui s'ha de fer. Copia el prompt i envia'l. Si l'agent s'atura pel límit de passos, respon `continua`.

## 1. Corregir el client React

**Agent:** `dev`

```text
El client React no funciona bé: quan envio el formulari la pàgina es recarrega, quan marco una tasca com a feta el canvi no es veu fins que refresco i a la consola surt un warning. Arregla-ho.
```

## 2. Esborrar tasques

**Agent:** `dev`

```text
Vull poder esborrar tasques. Afegeix un botó per esborrar cada tasca i fes que també s'esborri de la base de dades.
```

## 3. Afegir Tailwind

**Agent:** `build`

```text
Instal·la Tailwind al frontend i passa els estils actuals a Tailwind. Actualitza també les instruccions dels agents perquè el puguin fer servir.
```

## 4. Camp nou: data de venciment

**Agent:** `dev`

```text
Afegeix una data de venciment a les tasques. Vull poder posar-la quan creo una tasca, veure-la a la llista i canviar-la.
```

## 5. Filtrar tasques

**Agent:** `dev`

```text
Vull poder filtrar les tasques: veure-les totes, només les pendents o només les fetes.
```

## 6. Editar el títol d'una tasca

**Agent:** `dev`

```text
Vull poder editar el títol d'una tasca des de la llista.
```

## 7. Consultar la base de dades amb l'MCP

**Agent:** `dev`

```text
Fes servir l'MCP de SQLite per consultar la base de dades: digue'm quines taules i columnes hi ha i quines tasques hi ha guardades.
```

## 8. Tests de frontend

**Agent:** `dev`

```text
Afegeix tests del frontend amb Vitest per comprovar que es poden afegir tasques i marcar-les com a fetes.
```

## 9. Producció

**Agent:** `dev`

```text
Fes que en producció Flask serveixi el frontend compilat en lloc de només l'API, sense trencar el desenvolupament amb Vite.
```

## Exercici extra: Playwright

**Agent:** `dev`

```text
Afegeix tests amb Playwright per comprovar que es poden afegir tasques i marcar-les com a fetes.
```

## Exercicis amb ordres

Aquests exercicis fan servir les ordres personalitzades del projecte.

### Verificar amb `/prova`

**Ordre:** `/prova`

Després de qualsevol canvi, executa `/prova` per comprovar els tests i el build. Si alguna cosa falla, deixa que `dev` ho corregeixi i torna-ho a executar.

### Revisar amb `/revisa`

**Ordre:** `/revisa`

Després de fer l'exercici 1, executa `/revisa`. Llegeix les troballes del revisor i, si n'hi ha alguna de greu, envia-la a `dev` perquè la corregeixi.

### Afegir una ruta amb `/ruta`

**Ordre:** `/ruta GET /api/estadistiques que retorni quantes tasques hi ha pendents i quantes de fetes`

Espera el resultat i comprova'l amb `/prova`. Si vols mostrar-les al frontend, fes servir `/front Mostra les estadístiques a la part superior de la llista`.

### Repartir la feina amb `/back` i `/front`

**Ordres:**
- `/back Afegeix una prioritat (baixa, mitjana o alta) a les tasques, amb validació i tests.`
- `/front Afegeix un selector de prioritat al formulari i mostra-la a cada tasca.`

Executa primer `/back`, espera'n el resultat, i després `/front` perquè la interfície ja pugui comptar amb el camp nou. Acaba amb `/prova` i `/revisa`.

## Exercici extra: comprovar el contracte amb el plugin

**Agent:** `dev`

```text
Fes servir el tool contracte_api per comprovar que el frontend i l'API estan sincronitzats i explica'm el resultat.
```

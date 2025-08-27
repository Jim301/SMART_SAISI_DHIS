(function () {
    const bouton = document.createElement("button");
    bouton.innerText = "🎙️";
    bouton.title = "ON/OFF Dictée vocale (Shift ou clic)";
    //background crimson 
    Object.assign(bouton.style, {
        width: "50px",
        height: "50px",
        zIndex: "99999",
        padding: "0",
        fontSize: "24px",
        lineHeight: "50px",
        textAlign: "center",
        backgroundColor: "rgba(235, 5, 5, 0.19)",
        color: "white",
        border: "none",
        borderRadius: "50%",
        boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
        cursor: "pointer",
        position: "fixed",
        bottom: "20px",
        right: "20px"
    });

    const estAndroid = /android/i.test(navigator.userAgent);
    if (estAndroid) bouton.style.position = "absolute";

    bouton.addEventListener("mousedown", (e) => e.preventDefault());
    document.body.appendChild(bouton);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        alert("Web Speech API non disponible");
        return;
    }
    function lireTexte(texte) {
        const synth = window.speechSynthesis;

        // ✅ Attendre que les voix soient bien chargées
        if (synth.getVoices().length === 0) {
            synth.onvoiceschanged = () => lireTexte(texte); // rappel une fois les voix prêtes
            return;
        }

        const voix = synth.getVoices().find(v =>
            v.lang === "fr-FR" && v.name.includes("Google français")
        );

        const utterance = new SpeechSynthesisUtterance(texte);
        utterance.lang = "fr-FR"; // langue française
        utterance.pitch = 1;
        if (voix) {
            utterance.voice = voix;
        } else {
            console.warn("Voix française canadienne non trouvée, utilisation de la voix par défaut");
        }

        synth.cancel(); // annuler les précédentes synthèses
        synth.speak(utterance);
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "fr-FR";
    recognition.continuous = true;
    recognition.interimResults = false;

    let dictéeActive = false;
    let dernierTexte = "";
    let enCoursDeRedémarrage = false;

    function positionnerBoutonAuChamp() {
        if (!estAndroid) return;
        const champActif = document.activeElement;
        if (!champActif || champActif.tagName !== "INPUT") return;
        const rect = champActif.getBoundingClientRect();
        Object.assign(bouton.style, {
            top: `${rect.top + window.scrollY - 10}px`,
            left: `${rect.right + window.scrollX + 10}px`
        });
    }

    document.addEventListener("focusin", positionnerBoutonAuChamp);
    window.addEventListener("scroll", positionnerBoutonAuChamp);

    function motsVersNombre(mots) {
        const mapUnités = {
            un: 1,
            une: 1,
            es: 1,
            et: 1,
            à: 1,
            a: 1,
            est: 1,
            deux: 2,
            de: 2,
            tu: 2,
            te: 2,
            que: 2,
            du: 2,
            trois: 3,
            droit: 3,
            toi: 3,
            tois: 3,
            quatre: 4,
            cinq: 5,
            six: 6,
            site: 6,
            sept: 7,
            huit: 8,
            neuf: 9,
            dix: 10,
            onze: 11,
            douze: 12,
            treize: 13,
            quatorze: 14,
            quinze: 15,
            seize: 16,
            dixsept: 17,
            dixhuit: 18,
            dixneuf: 19
        };
        const mapDizaines = {
            vingt: 20,
            trente: 30,
            quarante: 40,
            cinquante: 50,
            soixante: 60,
            soixantedix: 70,
            quatrevingt: 80,
            quatrevingtdix: 90
        };

        mots = mots.replace(/-/g, "").replace(/\s/g, "").toLowerCase();
        if (mapUnités[mots]) return mapUnités[mots];
        if (mapDizaines[mots]) return mapDizaines[mots];
        for (let dizaine in mapDizaines) {
            if (mots.startsWith(dizaine)) {
                const base = mapDizaines[dizaine];
                const unité = mots.slice(dizaine.length);
                if (mapUnités[unité]) return base + mapUnités[unité];
            }
        }
        return null;
    }

    function auTableau(numero) {
        if (isNaN(numero)) {
            console.warn(`❌ Numéro invalide : ${numero}`);
            lireTexte('Tableau numéro quoi??');
            return;
        }

        lireTexte(`Passage au tableau numéro ${numero}`);

        const tabLink = document.querySelector(`#tabs ul li a[href="#tab-${numero}"]`);
        if (!tabLink) {
            console.warn(`❌ Lien d’onglet introuvable pour #tab-${numero}`);
            lireTexte(`Onglet numéro ${numero} non trouvé`);
            return;
        }

        tabLink.click();
        resetIndexTable(); // Réinitialiser l'index du table courant

        setTimeout(() => {
            const panel = document.getElementById(`tab-${numero}`);
            if (!panel) {
                console.warn(`❌ Panel 'tab-${numero}' non trouvé`);
                return;
            }

            const input = panel.querySelector('[name="entryfield"]');
            if (input) {
                input.focus();
            } else {
                console.warn(`⚠️ Champ 'entryfield' non trouvé dans #tab-${numero}`);
            }
        }, 300);
    }

    let indexTableCourant = 0;

    function changeTable(direction = "suivant") {
        const panneauActif = Array.from(document.querySelectorAll('.ui-tabs-panel'))
            .find(p => p.offsetParent !== null);
        if (!panneauActif) {
            lireTexte("Aucun onglet actif");
            return;
        }

        const tables = panneauActif.querySelectorAll("table");
        if (!tables.length) {
            lireTexte("Aucun tableau trouvé");
            return;
        }

        if (direction === "suivant") {
            if (indexTableCourant + 1 >= tables.length) {
                lireTexte("Dernier tableau atteint");
                return;
            }
            indexTableCourant++;
        } else if (direction === "precedent") {
            if (indexTableCourant <= 0) {
                lireTexte("Premier tableau atteint");
                return;
            }
            indexTableCourant--;
        } else if (direction === "dernier") {
            indexTableCourant = tables.length - 1;
        } else {
            lireTexte("Direction inconnue");
            return;
        }

        const table = tables[indexTableCourant];
        const champ = table.querySelector('[name="entryfield"]');
        if (champ) {
            champ.focus();
            lireTexte(`Table ${indexTableCourant + 1}`);
        } else {
            lireTexte(`Table ${indexTableCourant + 1} sans champ`);
        }
    }

    function resetIndexTable() {
        indexTableCourant = 0;
    }


    function effacerNull(mode = "0") {
        const tabs = document.querySelectorAll('[id^="tab-"]');

        let champsModifiés = 0;

        tabs.forEach(tab => {
            const champs = tab.querySelectorAll('[name="entryfield"]');
            champs.forEach(champ => {
                const valeurChamp = champ.value.trim();

                if (
                    (mode === "Delete" && !isNaN(valeurChamp) && valeurChamp !== "") ||
                    (mode === "0" && valeurChamp === "0")
                ) {
                    champ.value = "";
                    champsModifiés++;

                }
            });
        });

        if (champsModifiés > 0) {
            lireTexte(`${champsModifiés} champ${champsModifiés > 1 ? "s" : ""} effacé${champsModifiés > 1 ? "s" : ""}`);
        } else {
            lireTexte("Aucun zéro à effacer");
        }
    }

    function effacerChamps(scope = "tableau", mode = "tout") {
        const panneauActif = Array.from(document.querySelectorAll('.ui-tabs-panel'))
            .find(p => p.offsetParent !== null);

        if (!panneauActif) {
            lireTexte("Aucun onglet actif");
            return;
        }

        let champs = [];

        if (scope === "onglet") {
            champs = panneauActif.querySelectorAll('[name="entryfield"]');
        } else if (scope === "tableau") {
            const tables = panneauActif.querySelectorAll("table");
            if (!tables.length || indexTableCourant >= tables.length) {
                lireTexte("Aucun tableau courant");
                return;
            }

            const table = tables[indexTableCourant];

            if (mode === "suivant") {
                const trActive = table.querySelector("tr:has([name='entryfield']:focus)");
                if (!trActive) {
                    lireTexte("Aucune ligne active trouvée");
                    return;
                }

                let effacer = false;
                champs = [];

                table.querySelectorAll("tr").forEach(tr => {
                    if (effacer) {
                        const inputs = tr.querySelectorAll('[name="entryfield"]');
                        inputs.forEach(input => champs.push(input));
                    }
                    if (tr === trActive) effacer = true;
                });

            } else {
                champs = table.querySelectorAll('[name="entryfield"]');
            }
        } else {
            lireTexte("Option d'effacement invalide");
            return;
        }

        let nb = 0;
        champs.forEach(champ => {
            champ.value = "";
            nb++;
        });

        let cible = "champs";
        if (scope === "onglet") cible = "onglet";
        else if (mode === "suivant") cible = "lignes suivantes";
        else cible = "tableau";

        lireTexte(`${nb} champ${nb > 1 ? "s" : ""} effacé${nb > 1 ? "s" : ""} dans le ${cible}`);
    }


    function xmult(valeur, repetition) {
        if (isNaN(valeur) || isNaN(repetition)) {
            console.log("Valeur ou répétition invalide");
            return;
        }

        const champs = Array.from(document.querySelectorAll('[name="entryfield"]'));
        const actif = document.activeElement;
        let index = champs.indexOf(actif);

        if (index === -1) {
            lireTexte("Aucun champ actif");
            return;
        }

        let remplis = 0;

        for (let i = 0; i < repetition && index < champs.length; i++) {
            const champ = champs[index];
            if (champ && champ.name === "entryfield") {
                champ.value = valeur;
                remplis++;
            }
            index++;
        }
        // Focus uniquement sur le prochain champ
        if (index < champs.length && champs[index].name === "entryfield") {
            champs[index].focus();
        }
        console.log(`${valeur} rempli ${remplis} fois`);
    }


    function terminer() {
        const bouton = document.getElementById("completeButton");
        if (bouton && !bouton.disabled) {
            bouton.click();
            lireTexte("OK");
        } else {
            console.warn("🔒 Le bouton Terminer est désactivé.");
        }
    }

    function focusLigne(direction = "suivante", memeColonne = true) {
        const actif = document.activeElement;
        if (!actif || actif.name !== "entryfield") return;

        const ligneActuelle = actif.closest("tr");
        if (!ligneActuelle) return;

        const lignes = Array.from(document.querySelectorAll("tr"));
        const indexLigneActuelle = lignes.indexOf(ligneActuelle);
        if (indexLigneActuelle === -1) return;

        const champsActuels = Array.from(ligneActuelle.querySelectorAll('[name="entryfield"]'));
        const indexColonneAct = champsActuels.indexOf(actif);

        const pas = direction === "suivante" ? 1 : -1;
        let i = indexLigneActuelle + pas;

        while (i >= 0 && i < lignes.length) {
            const ligne = lignes[i];
            const champs = Array.from(ligne.querySelectorAll('[name="entryfield"]'));
            if (champs.length > 0) {
                let indexCible = indexColonneAct;
                if (memeColonne) {
                    const decalage = champsActuels.length - champs.length;
                    indexCible = Math.max(0, indexColonneAct - decalage);
                    if (indexCible >= champs.length) indexCible = champs.length - 1;
                } else {
                    indexCible = 0;
                }

                document.activeElement.blur();
                champs[indexCible].focus();
                return;
            }
            i += pas;
        }


        lireTexte(direction === "suivante" ? "Dernière ligne atteinte" : "Première ligne atteinte");
    }

    let ligneCopiée = [];

    function copierLigneActuelle() {
        const actif = document.activeElement;
        if (!actif || actif.name !== "entryfield") return;

        const ligne = actif.closest("tr");
        if (!ligne) return;

        const champs = Array.from(ligne.querySelectorAll('[name="entryfield"]'));
        ligneCopiée = champs.map(c => c.value);
        console.log("Ligne copiée :", ligneCopiée);
        lireTexte("copiée");
    }

    function collerDroiteVersFocus() {
        if (!ligneCopiée || ligneCopiée.length === 0) {
            lireTexte("Aucune ligne copiée");
            return;
        }

        const actif = document.activeElement;
        if (!actif || actif.name !== "entryfield") return;

        const ligne = actif.closest("tr");
        if (!ligne) return;

        const champs = Array.from(ligne.querySelectorAll('[name="entryfield"]'));
        const indexFocus = champs.indexOf(actif);
        if (indexFocus === -1) return;

        const nbChamps = champs.length;
        const decalage = nbChamps - 1 - indexFocus;

        let remplis = 0;
        // const indexCopie = i - decalage;
        let indexCopie = ligneCopiée.length - 1;

        for (let i = nbChamps - 1; i >= indexFocus; i--) {

            if (champs[i] && ligneCopiée[indexCopie] !== undefined) {
                champs[i].value = ligneCopiée[indexCopie];
                champs[i].dispatchEvent(new Event('input', { bubbles: true }));
                champs[i].dispatchEvent(new Event('change', { bubbles: true }));
                remplis++;
                indexCopie--;
            }
        }

        lireTexte("fini");
    }

    function copierCollerDroiteVersFocus() {

        const champActif = document.activeElement;

        if (!champActif || champActif.name !== "entryfield") {
            console.warn("Aucun champ entryfield actif");
            return null;
        }

        // Trouver la table parente du champ actif
        const table = champActif.closest("table");
        if (!table) {
            console.warn("Table non trouvée depuis le champ actif");
            return null;
        }

        // Récupérer toutes les lignes de ce tableau
        const lignes = Array.from(table.querySelectorAll("tr"));

        // Ligne actuelle (celle en focus)
        const ligneActuelle = champActif.closest("tr");
        if (!ligneActuelle) return;

        const indexActuelle = lignes.indexOf(ligneActuelle);

        // Trouver la dernière ligne avant la ligne actuelle qui a au moins un champ non vide
        let ligneCible = null;
        // Parcours en arrière à partir de la ligne précédente
        for (let i = indexActuelle - 1; i >= 0; i--) {
            const champs = Array.from(lignes[i].querySelectorAll('[name="entryfield"]'));
            if (champs.length > 0 && champs.some(c => c.value.trim() !== "")) {
                ligneCible = lignes[i];
                break; // On s'arrête dès qu'on trouve une ligne non vide
            }
        }

        if (!ligneCible) {
            lireTexte("Aucune ligne avec des champs remplis trouvée");
            return;
        }

        const champsPrecedents = Array.from(ligneCible.querySelectorAll('[name="entryfield"]'));
        const valeursPrecedentes = champsPrecedents.map(c => c.value);

        const champsActuels = Array.from(ligneActuelle.querySelectorAll('[name="entryfield"]'));
        const indexFocus = champsActuels.indexOf(champActif);
        if (indexFocus === -1) return;

        const nbChamps = champsActuels.length;
        const decalage = nbChamps - 1 - indexFocus;

        let remplis = 0;
        let indexCopie = champsPrecedents.length - 1;

        for (let i = nbChamps - 1; i >= indexFocus; i--) {

            if (champsActuels[i] && valeursPrecedentes[indexCopie] !== undefined) {
                champsActuels[i].value = valeursPrecedentes[indexCopie];
                champsActuels[i].dispatchEvent(new Event('input', { bubbles: true }));
                champsActuels[i].dispatchEvent(new Event('change', { bubbles: true }));
                remplis++;
                indexCopie--;
            }
        }

        lireTexte("magique");
    }



    recognition.onresult = function (event) {
        let texte = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
        if (texte === "répète" || texte === "encore") {
            texte = dernierTexte; // Réutiliser la dernière commande
        }
        // if (texte === dernierTexte) return;
        dernierTexte = texte;
        console.log("🎙️ Texte dicté :", texte);

        const champs = Array.from(document.querySelectorAll('input.entryfield[tabindex]'));
        champs.sort((a, b) => parseInt(a.tabIndex) - parseInt(b.tabIndex));

        let current = document.activeElement;
        let index = champs.indexOf(current);
        const mots = texte.split(/\s+/);
        const matchTableau = texte.match(/\btable\w*\s+([a-zéèê0-9\-]+)/i);

        if (matchTableau) {
            const valeur = matchTableau[1].toLowerCase().trim();
            const numero = /^\d+$/.test(valeur) ? parseInt(valeur) : motsVersNombre(valeur);
            auTableau(numero); // ✅ Appelle la fonction
            return;
        }

        if (texte.toLowerCase().includes("nulle") || texte.toLowerCase().includes("nul") || texte.toLowerCase().includes("null")) {
            effacerNull();
            return;
        }
        if (texte === "effacer" || texte === "faché") {
            effacerChamps("tableau", "suivant");
            return;
        }
        if (texte === "effacer tableau") {
            effacerChamps("tableau", "tout");
            return;
        }
        if (texte === "effacer tout" || texte === "effacer onglet") {
            effacerChamps("onglet", "tout");
            return;
        }


        if (texte.toLowerCase().includes("terminer") || texte.toLowerCase().includes("finir") || texte.toLowerCase().includes("compléter") || texte.toLowerCase().includes("ok")) {
            terminer();
            return;
        }

        const matchMultiplication = texte.match(/(\d+|[a-zéèê]+)\s+(fois|x)\s+(\d+|[a-zéèê]+)/i);
        if (matchMultiplication) {
            const valeur = motsVersNombre(matchMultiplication[1]);
            const repetition = motsVersNombre(matchMultiplication[3]);

            xmult(valeur, repetition);
            return;
        }

        // Navigation par commande vocale
        const navVocale = texte.match(/\s+(suivante|précédente)(?:\s+ligne)?/i);
        if (navVocale) {
            const direction = navVocale[0].toLowerCase() === "suivante" ? "suivante" : "precedente";
            const memeColonne = /\s+ligne/.test(texte);
            focusLigne(direction, memeColonne);
            return;
        }

        if (texte === "ensuite" || texte === "suite") {
            changeTable("suivant");
            return;
        }

        if (texte === "avant" || texte === "vent" || texte === "vend") {
            changeTable("precedent");
            return;
        }
        if (texte === "dernier" || texte === "fin") {
            changeTable("dernier");
            return;
        }


        let erreurFocus = false;
        for (let mot of mots) {
            const motMin = mot.toLocaleLowerCase().trim();
            // ❌ Ignore les mots contenant "table" ou "tableau"
            if (/^table\w*/i.test(motMin)) {
                break; // Ignore ce mot et passe au suivant
            }

            if (/^effacer\w*/i.test(motMin)) {
                break; // Ignore ce mot et passe au suivant
            }
            if (motMin === "next") {
                if (index + 1 < champs.length) {
                    index++;
                    current = champs[index];
                    current.focus();
                }
                continue;
            }
            const nombre = /^\d+$/.test(mot) ? parseInt(mot) : motsVersNombre(mot);
            if (!isNaN(nombre)) {
                if (current && current.name === "entryfield") current.value = nombre;
                if (index + 1 < champs.length) {
                    index++;
                    current = champs[index];
                    current.focus();
                }
                continue
            }

            erreurFocus = true;
        }
        if (erreurFocus) {
            lireTexte("Quelque mot incompris");
        } else {
            lireTexte("fini");
        }
    };

    function mettreAJourBouton(actif) {
        dictéeActive = actif;
        bouton.innerText = actif ? "🟢" : "🎙️";
        bouton.style.backgroundColor = actif ? "green" : "rgba(235, 5, 5, 0.19)";
        bouton.disabled = false;
    }

    recognition.onstart = () => {
        lireTexte("PARLER");
        mettreAJourBouton(true);
        enCoursDeRedémarrage = false;
    };

    recognition.onend = () => {
        console.log("⏸️ Dictée arrêtée");
        lireTexte("STOP");
        if (dictéeActive && !enCoursDeRedémarrage) {
            enCoursDeRedémarrage = true;
            setTimeout(() => {
                recognition.start();
            }, 300);
        } else {
            mettreAJourBouton(false);
        }
    };

    recognition.onerror = (event) => {
        console.log("⚠️ Erreur de reconnaissance :", event.error);
        lireTexte("Oh Oh!!!");
        bouton.disabled = false;
        mettreAJourBouton(true);
    };

    bouton.onclick = () => {
        if (!dictéeActive) {
            try {
                bouton.disabled = true;
                recognition.start();
            } catch (err) {
                console.error("⚠️ Erreur démarrage :", err);
                bouton.disabled = false;
            }
        } else {
            recognition.stop();
            mettreAJourBouton(false);
        }
    };

    document.addEventListener("keydown", function (e) {

        // Empêcher les touches à effet automatique
        if (["Enter", "ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault(); // ← bloque l'action native
            e.stopPropagation(); // ← bloque la propagation aux autres scripts
        }

        if (e.shiftKey && e.ctrlKey) {
            e.preventDefault(); // éviter tout effet indésirable du raccourci
            bouton.click();     // déclenche le clic du bouton
        }

        if (e.ctrlKey && /^[1-9]$/.test(e.key)) {
            const numero = parseInt(e.key);
            auTableau(numero); // ✅ Appelle la même fonction
        }

        if (e.ctrlKey && e.key === "ArrowRight") {
            changeTable("suivant");
            e.preventDefault();
        }
        if (e.ctrlKey && e.key === "ArrowLeft") {
            changeTable("precedent");
            e.preventDefault();
        }
        if (e.ctrlKey && e.key === "End") {
            changeTable("dernier");
            e.preventDefault();
        }
        if (e.altKey && e.key === "0") {
            effacerNull();
        }
        if (e.altKey && e.key === "Delete") {
            effacerNull("Delete");
            e.preventDefault();
            e.stopPropagation();
        }

        if (e.ctrlKey && e.key === "Enter") {
            terminer();
        }
        // Ex : Alt + 2 . 5 → xmult(2, 5)
        if (e.altKey && /^[0-9.]$/.test(e.key)) {
            raccourci += e.key;
            clearTimeout(timeoutRaccourci);

            timeoutRaccourci = setTimeout(() => {
                const parts = raccourci.split(".");
                if (parts.length === 2) {
                    const valeur = parseInt(parts[0]);
                    const repetition = parseInt(parts[1]);
                    xmult(valeur, repetition);
                }
                raccourci = "";
            }, 400); // 400 ms pour taper ex: 2 . 5
        }

        if (e.ctrlKey && e.altKey) {
            captureActive = !captureActive;

            if (captureActive) {
                capturedSequence = [];
                inputListeners.clear();

                const champs = document.querySelectorAll('[name="entryfield"]');

                champs.forEach((champ, idx) => {
                    const listener = () => {
                        capturedSequence[idx] = champ.value;
                    };
                    champ.addEventListener("input", listener);
                    inputListeners.set(champ, listener);
                });
                console.log("🎯 Capture multi ON");
            } else {
                inputListeners.forEach((listener, champ) => {
                    champ.removeEventListener("input", listener);
                });
                inputListeners.clear();
                console.log("🛑 Capture OFF ➤ Données :", capturedSequence);
            }

            e.preventDefault();
        }
        if (e.ctrlKey && e.metaKey) {
            const champs = document.querySelectorAll('[name="entryfield"]');
            let remplis = 0;

            for (let i = 0; i < champs.length && i < capturedSequence.length; i++) {
                const champ = champs[i];
                const val = capturedSequence[i];

                if (champ && val !== undefined) {
                    champ.value = val;
                    remplis++;
                }
            }

            if (remplis > 0) {
                lireTexte(`Rejouée`);
            } else {
                lireTexte("Aucune commande capturée");
            }

            e.preventDefault();
        }

        if (e.key === "ArrowDown") {
            e.preventDefault();
            e.stopPropagation();
            focusLigne("suivante", true);
        }

        if (e.key === "ArrowUp") {
            e.preventDefault();
            e.stopPropagation();
            focusLigne("precedente", true);
        }
        if (e.key === "Enter") {
            const direction = e.shiftKey ? "precedente" : "suivante";
            e.preventDefault();
            e.stopPropagation();
            focusLigne(direction, false);
        }

        // ALT + L → Effacer lignes suivantes
        if (e.altKey && e.key.toLowerCase() === "l") {
            effacerChamps("tableau", "suivant");
            e.preventDefault();
        }

        // ALT + T → Effacer tableau courant
        if (e.altKey && e.key.toLowerCase() === "t") {
            effacerChamps("tableau", "tout");
            e.preventDefault();
        }

        // ALT + O → Effacer tout l'onglet
        if (e.altKey && e.key.toLowerCase() === "o") {
            effacerChamps("onglet", "tout");
            e.preventDefault();
        }

        // Alt + M = mémoriser ligne (copier)
        if (e.altKey && e.key.toLowerCase() === "c") {
            copierLigneActuelle();
            e.preventDefault();
        }

        // Alt + N = coller après le champ en focus
        if (e.altKey && e.key.toLowerCase() === "v") {
            collerDroiteVersFocus();
            e.preventDefault();
        }

        if (e.altKey && e.key.toLowerCase() === "x") {
            copierCollerDroiteVersFocus();
            e.preventDefault();
        }
    }, true);

    document.addEventListener("keyup", function (e) {
        if (["Enter", "ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);



    let raccourci = "";
    let timeoutRaccourci;
    let captureActive = false;
    let capturedSequence = [];
    let inputListeners = new Map();



})();
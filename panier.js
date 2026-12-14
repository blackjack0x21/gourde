// ===== Panier Hydra =====
// Le panier est enregistré dans le navigateur (localStorage),
// il est donc conservé d'une page à l'autre et après un rechargement.
{
  const CLE = 'hydra-panier';
  const LIVRAISON = 490;       // 4,90 € en centimes
  const SEUIL_GRATUIT = 4000;  // livraison offerte dès 40 €
  const CONTENANCES = ['350 ml', '500 ml', '750 ml', '1 L'];

  // Catalogue : prix en centimes pour éviter les erreurs d'arrondi
  const CATALOGUE = {
    lagon:  { nom: 'Gourde Lagon',     prix: 2490, couleur: '#2a9d8f', taille: '',        contenance: '500 ml' },
    nuit:   { nom: 'Gourde Nuit',      prix: 3290, couleur: '#264653', taille: 'grande',  contenance: '1 L' },
    soleil: { nom: 'Gourde Soleil',    prix: 2390, couleur: '#f28f3b', taille: '',        contenance: '750 ml' },
    kids:   { nom: 'Gourde Kids',      prix: 1890, couleur: '#e76f8a', taille: 'petite',  contenance: '350 ml' },
    foret:  { nom: 'Gourde Forêt',     prix: 2490, couleur: '#8ab17d', taille: '',        contenance: '500 ml' },
    inox:   { nom: 'Gourde Inox Brut', prix: 2990, couleur: '#b8c4c9', taille: 'grande',  contenance: '1 L' },
  };

  const euros = (c) => (c / 100).toFixed(2).replace('.', ',') + ' €';

  // --- Lecture / écriture (on ignore toute donnée invalide) ---
  function lire() {
    try {
      const brut = JSON.parse(localStorage.getItem(CLE)) || [];
      return brut.filter((l) =>
        l && CATALOGUE[l.slug] && CONTENANCES.includes(l.contenance) &&
        Number.isInteger(l.qte) && l.qte > 0
      );
    } catch (e) {
      return [];
    }
  }

  function ecrire(lignes) {
    try { localStorage.setItem(CLE, JSON.stringify(lignes)); } catch (e) { /* stockage indisponible */ }
    majCompteur(lignes);
  }

  function ajouter(slug, contenance, qte) {
    const lignes = lire();
    const ligne = lignes.find((l) => l.slug === slug && l.contenance === contenance);
    if (ligne) ligne.qte = Math.min(ligne.qte + qte, 99);
    else lignes.push({ slug, contenance, qte });
    ecrire(lignes);
  }

  // --- Compteur dans l'en-tête ---
  function majCompteur(lignes = lire()) {
    const total = lignes.reduce((s, l) => s + l.qte, 0);
    document.querySelectorAll('.panier-compteur').forEach((el) => {
      el.textContent = total;
      el.hidden = total === 0;
    });
  }

  // --- Message de confirmation ---
  let minuteur;
  function notifier(texte) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.innerHTML = '<span></span><a href="panier.html">Voir le panier</a>';
      document.body.appendChild(toast);
    }
    toast.querySelector('span').textContent = texte;
    toast.classList.add('visible');
    clearTimeout(minuteur);
    minuteur = setTimeout(() => toast.classList.remove('visible'), 3500);
  }

  // --- Page produit : formulaire « Ajouter au panier » ---
  document.querySelectorAll('.form-panier').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const slug = form.dataset.produit;
      const contenance = form.querySelector('input[name="contenance"]:checked')?.value;
      const qte = Math.max(1, Math.min(20, parseInt(form.querySelector('input[name="quantite"]').value, 10) || 1));
      if (!CATALOGUE[slug] || !CONTENANCES.includes(contenance)) return;
      ajouter(slug, contenance, qte);
      notifier(`${qte} × ${CATALOGUE[slug].nom} ${contenance} ajouté au panier`);
    });
  });

  // --- Accueil : boutons « Ajouter » rapides (contenance par défaut) ---
  document.querySelectorAll('[data-ajouter]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const p = CATALOGUE[btn.dataset.ajouter];
      if (!p) return;
      ajouter(btn.dataset.ajouter, p.contenance, 1);
      notifier(`${p.nom} ${p.contenance} ajoutée au panier`);
    });
  });

  // --- Page panier ---
  const zone = document.getElementById('panier-lignes');
  if (zone) {
    const vide = document.getElementById('panier-vide');
    const contenu = document.getElementById('panier-contenu');

    function afficher() {
      const lignes = lire();
      vide.hidden = lignes.length > 0;
      contenu.hidden = lignes.length === 0;

      zone.innerHTML = lignes.map((l, i) => {
        const p = CATALOGUE[l.slug];
        return `
        <article class="ligne-panier">
          <a href="produit-${l.slug}.html" class="ligne-visuel">
            <div class="gourde ${p.taille}" style="--couleur:${p.couleur}">
              <div class="bouchon"></div><div class="col"></div><div class="corps"></div>
            </div>
          </a>
          <div class="ligne-infos">
            <h3><a href="produit-${l.slug}.html">${p.nom}</a></h3>
            <p>${l.contenance} · ${euros(p.prix)} l'unité</p>
            <button class="lien-suppr" data-suppr="${i}">Retirer</button>
          </div>
          <div class="quantite">
            <button data-moins="${i}" aria-label="Retirer un">−</button>
            <span>${l.qte}</span>
            <button data-plus="${i}" aria-label="Ajouter un">+</button>
          </div>
          <strong class="ligne-total">${euros(p.prix * l.qte)}</strong>
        </article>`;
      }).join('');

      const sousTotal = lignes.reduce((s, l) => s + CATALOGUE[l.slug].prix * l.qte, 0);
      const livraison = sousTotal >= SEUIL_GRATUIT ? 0 : LIVRAISON;
      document.getElementById('sous-total').textContent = euros(sousTotal);
      document.getElementById('livraison').textContent = livraison ? euros(livraison) : 'Offerte';
      document.getElementById('total').textContent = euros(sousTotal + livraison);

      const reste = SEUIL_GRATUIT - sousTotal;
      document.getElementById('seuil').textContent = reste > 0
        ? `Plus que ${euros(reste)} pour la livraison offerte !`
        : 'Vous bénéficiez de la livraison offerte.';
      document.getElementById('seuil-barre').style.width = Math.min(100, sousTotal / SEUIL_GRATUIT * 100) + '%';
    }

    zone.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const lignes = lire();
      const i = Number(b.dataset.plus ?? b.dataset.moins ?? b.dataset.suppr);
      if (!lignes[i]) return;
      if ('plus' in b.dataset) lignes[i].qte = Math.min(lignes[i].qte + 1, 99);
      if ('moins' in b.dataset) lignes[i].qte -= 1;
      if ('suppr' in b.dataset || lignes[i].qte < 1) lignes.splice(i, 1);
      ecrire(lignes);
      afficher();
    });

    document.getElementById('vider').addEventListener('click', () => {
      ecrire([]);
      afficher();
    });

    afficher();
  }

  // Met à jour le panier si on le modifie dans un autre onglet
  window.addEventListener('storage', (e) => {
    if (e.key !== CLE) return;
    if (zone) location.reload();
    else majCompteur();
  });

  majCompteur();
}

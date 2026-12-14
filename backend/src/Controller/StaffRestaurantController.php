<?php

namespace App\Controller;

use App\Entity\CategoriePlat;
use App\Entity\CreneauService;
use App\Entity\MenuPDF;
use App\Entity\Plat;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/staff/restaurant')]
class StaffRestaurantController extends AbstractController
{
    use LectureTrait;

    public function __construct(private EntityManagerInterface $em)
    {
    }

    // ---------- Catégories ----------

    #[Route('/categories', methods: ['POST'])]
    public function creerCategorie(Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $nom = trim((string) ($d['nom'] ?? ''));
        if ($nom === '') {
            return $this->json(['erreur' => 'Le nom est obligatoire.'], 422);
        }

        $categorie = new CategoriePlat();
        $categorie->setNom($nom)->setOrdre((int) ($d['ordre'] ?? 0));
        $this->em->persist($categorie);
        $this->em->flush();

        return $this->json(['id' => $categorie->getId()], 201);
    }

    #[Route('/categories/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifierCategorie(CategoriePlat $categorie, Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $nom = trim((string) ($d['nom'] ?? ''));
        if ($nom === '') {
            return $this->json(['erreur' => 'Le nom est obligatoire.'], 422);
        }

        $categorie->setNom($nom)->setOrdre((int) ($d['ordre'] ?? $categorie->getOrdre()));
        $this->em->flush();

        return $this->json(['id' => $categorie->getId()]);
    }

    #[Route('/categories/{id}', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function supprimerCategorie(CategoriePlat $categorie): JsonResponse
    {
        if ($this->em->getRepository(Plat::class)->count(['categorie' => $categorie]) > 0) {
            return $this->json(['erreur' => 'Cette categorie contient des plats : deplacez-les ou supprimez-les d\'abord.'], 409);
        }

        $this->em->remove($categorie);
        $this->em->flush();

        return $this->json(null, 204);
    }

    // ---------- Plats ----------

    #[Route('/plats', methods: ['GET'])]
    public function plats(): JsonResponse
    {
        $plats = $this->em->getRepository(Plat::class)->findBy([], ['id' => 'ASC']);

        return $this->json(array_map(fn (Plat $p) => $this->platVersTableau($p), $plats));
    }

    #[Route('/plats', methods: ['POST'])]
    public function creerPlat(Request $request): JsonResponse
    {
        $plat = new Plat();
        $erreur = $this->remplirPlat($plat, $this->lireJson($request));
        if ($erreur) {
            return $erreur;
        }

        $this->em->persist($plat);
        $this->em->flush();

        return $this->json($this->platVersTableau($plat), 201);
    }

    #[Route('/plats/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifierPlat(Plat $plat, Request $request): JsonResponse
    {
        $erreur = $this->remplirPlat($plat, $this->lireJson($request));
        if ($erreur) {
            return $erreur;
        }

        $this->em->flush();

        return $this->json($this->platVersTableau($plat));
    }

    /** Active ou masque un plat sans le supprimer. */
    #[Route('/plats/{id}/actif', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function changerActif(Plat $plat, Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        if (!array_key_exists('actif', $d)) {
            return $this->json(['erreur' => 'Le champ actif (true ou false) est obligatoire.'], 422);
        }

        $plat->setActif((bool) $d['actif']);
        $this->em->flush();

        return $this->json($this->platVersTableau($plat));
    }

    #[Route('/plats/{id}', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function supprimerPlat(Plat $plat): JsonResponse
    {
        $this->em->remove($plat);
        $this->em->flush();

        return $this->json(null, 204);
    }

    // ---------- Horaires et capacité ----------

    #[Route('/creneaux/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifierCreneau(CreneauService $creneau, Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $ouverture = $this->lireHeure($d['heureOuverture'] ?? null);
        $fermeture = $this->lireHeure($d['heureFermeture'] ?? null);
        $capacite = (int) ($d['capaciteMax'] ?? 0);

        if (!$ouverture || !$fermeture) {
            return $this->json(['erreur' => 'Horaires invalides. Format attendu : HH:MM.'], 422);
        }
        if ($fermeture <= $ouverture) {
            return $this->json(['erreur' => 'La fermeture doit etre apres l\'ouverture.'], 422);
        }
        if ($capacite < 1) {
            return $this->json(['erreur' => 'La capacite doit etre superieure a 0.'], 422);
        }

        $creneau->setHeureOuverture($ouverture)->setHeureFermeture($fermeture)->setCapaciteMax($capacite);
        $this->em->flush();

        return $this->json(['id' => $creneau->getId()]);
    }

    // ---------- Menu PDF ----------

    #[Route('/menu-pdf', methods: ['POST'])]
    public function televerserMenu(
        Request $request,
        #[Autowire('%kernel.project_dir%/public/uploads/menus')]
        string $dossier,
    ): JsonResponse {
        $fichier = $request->files->get('fichier');
        if (!$fichier) {
            return $this->json(['erreur' => 'Aucun fichier recu (champ "fichier").'], 422);
        }
        if (strtolower((string) $fichier->getClientOriginalExtension()) !== 'pdf'
            || file_get_contents($fichier->getPathname(), false, null, 0, 5) !== '%PDF-') {
            return $this->json(['erreur' => 'Le fichier doit etre un PDF.'], 422);
        }
        if ($fichier->getSize() > 5 * 1024 * 1024) {
            return $this->json(['erreur' => 'Le fichier depasse 5 Mo.'], 422);
        }

        $nom = 'menu-'.date('Ymd-His').'.pdf';
        $fichier->move($dossier, $nom);

        // Un seul menu actif à la fois.
        foreach ($this->em->getRepository(MenuPDF::class)->findBy(['actif' => true]) as $ancien) {
            $ancien->setActif(false);
        }

        $menu = new MenuPDF();
        $menu->setTitre(trim((string) $request->request->get('titre', '')) ?: 'Menu')
            ->setFichier($nom)
            ->setDateMiseAJour(new \DateTimeImmutable())
            ->setActif(true);
        $this->em->persist($menu);
        $this->em->flush();

        return $this->json(['id' => $menu->getId(), 'url' => '/uploads/menus/'.$nom], 201);
    }

    // ---------- Outils ----------

    private function remplirPlat(Plat $plat, array $d): ?JsonResponse
    {
        $nom = trim((string) ($d['nom'] ?? ''));
        $prix = $d['prix'] ?? null;
        $categorie = $this->em->getRepository(CategoriePlat::class)->find((int) ($d['categorieId'] ?? 0));

        if ($nom === '') {
            return $this->json(['erreur' => 'Le nom est obligatoire.'], 422);
        }
        if (!is_numeric($prix) || (float) $prix < 0) {
            return $this->json(['erreur' => 'Prix invalide.'], 422);
        }
        if (!$categorie) {
            return $this->json(['erreur' => 'Categorie inconnue.'], 422);
        }

        $plat->setNom($nom)
            ->setDescription($this->lireTexteOptionnel($d, 'description'))
            ->setPrix(number_format((float) $prix, 2, '.', ''))
            ->setImage($this->lireTexteOptionnel($d, 'image'))
            ->setCategorie($categorie);

        if (array_key_exists('actif', $d)) {
            $plat->setActif((bool) $d['actif']);
        }
        if (array_key_exists('recommande', $d)) {
            $plat->setRecommande((bool) $d['recommande']);
        }

        return null;
    }

    private function platVersTableau(Plat $p): array
    {
        return [
            'id' => $p->getId(),
            'nom' => $p->getNom(),
            'description' => $p->getDescription(),
            'prix' => (float) $p->getPrix(),
            'actif' => $p->isActif(),
            'recommande' => $p->isRecommande(),
            'image' => $p->getImage(),
            'categorie' => ['id' => $p->getCategorie()->getId(), 'nom' => $p->getCategorie()->getNom()],
        ];
    }
}
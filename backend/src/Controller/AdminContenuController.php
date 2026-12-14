<?php

namespace App\Controller;

use App\Entity\PageContenu;
use App\Entity\ParametreGeneral;
use App\Entity\PhotoGalerie;
use App\Entity\QuestionFAQ;
use App\Enum\CategorieMedia;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/admin')]
class AdminContenuController extends AbstractController
{
    use LectureTrait;

    public function __construct(private EntityManagerInterface $em)
    {
    }

    // ---------- Pages ----------

    #[Route('/pages', methods: ['POST'])]
    public function creerPage(Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $slug = trim((string) ($d['slug'] ?? ''));
        $titre = trim((string) ($d['titre'] ?? ''));
        $contenu = (string) ($d['contenu'] ?? '');

        if (!preg_match('/^[a-z0-9-]{1,100}$/', $slug)) {
            return $this->json(['erreur' => 'Slug invalide (minuscules, chiffres et tirets).'], 422);
        }
        if ($titre === '' || mb_strlen($titre) > 150 || trim($contenu) === '') {
            return $this->json(['erreur' => 'Titre (150 max) et contenu obligatoires.'], 422);
        }
        if ($this->em->getRepository(PageContenu::class)->findOneBy(['slug' => $slug])) {
            return $this->json(['erreur' => 'Ce slug existe deja.'], 409);
        }

        $page = (new PageContenu())->setSlug($slug)->setTitre($titre)->setContenu($contenu);
        $this->em->persist($page);
        $this->em->flush();

        return $this->json(['id' => $page->getId()], 201);
    }

    #[Route('/pages/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifierPage(PageContenu $page, Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $titre = trim((string) ($d['titre'] ?? ''));
        $contenu = (string) ($d['contenu'] ?? '');
        if ($titre === '' || mb_strlen($titre) > 150 || trim($contenu) === '') {
            return $this->json(['erreur' => 'Titre (150 max) et contenu obligatoires.'], 422);
        }

        $page->setTitre($titre)->setContenu($contenu);
        $this->em->flush();

        return $this->json(['id' => $page->getId()]);
    }

    #[Route('/pages/{id}', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function supprimerPage(PageContenu $page): JsonResponse
    {
        $this->em->remove($page);
        $this->em->flush();

        return $this->json(null, 204);
    }

    // ---------- FAQ ----------

    #[Route('/faq', methods: ['POST'])]
    public function creerFaq(Request $request): JsonResponse
    {
        $faq = new QuestionFAQ();
        if ($erreur = $this->remplirFaq($faq, $this->lireJson($request))) {
            return $erreur;
        }
        $this->em->persist($faq);
        $this->em->flush();

        return $this->json(['id' => $faq->getId()], 201);
    }

    #[Route('/faq/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifierFaq(QuestionFAQ $faq, Request $request): JsonResponse
    {
        if ($erreur = $this->remplirFaq($faq, $this->lireJson($request))) {
            return $erreur;
        }
        $this->em->flush();

        return $this->json(['id' => $faq->getId()]);
    }

    #[Route('/faq/{id}', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function supprimerFaq(QuestionFAQ $faq): JsonResponse
    {
        $this->em->remove($faq);
        $this->em->flush();

        return $this->json(null, 204);
    }

    // ---------- Galerie ----------

    #[Route('/galerie', methods: ['POST'])]
    public function creerPhoto(Request $request): JsonResponse
    {
        $photo = new PhotoGalerie();
        if ($erreur = $this->remplirPhoto($photo, $this->lireJson($request))) {
            return $erreur;
        }
        $this->em->persist($photo);
        $this->em->flush();

        return $this->json(['id' => $photo->getId()], 201);
    }

    #[Route('/galerie/{id}', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function modifierPhoto(PhotoGalerie $photo, Request $request): JsonResponse
    {
        if ($erreur = $this->remplirPhoto($photo, $this->lireJson($request))) {
            return $erreur;
        }
        $this->em->flush();

        return $this->json(['id' => $photo->getId()]);
    }

    #[Route('/galerie/{id}', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function supprimerPhoto(PhotoGalerie $photo): JsonResponse
    {
        $this->em->remove($photo);
        $this->em->flush();

        return $this->json(null, 204);
    }

    // ---------- Paramètres ----------

    #[Route('/parametres', methods: ['GET'])]
    public function parametres(): JsonResponse
    {
        $liste = $this->em->getRepository(ParametreGeneral::class)->findBy([], ['cle' => 'ASC']);

        return $this->json(array_map(fn (ParametreGeneral $p) => ['cle' => $p->getCle(), 'valeur' => $p->getValeur()], $liste));
    }

    #[Route('/parametres/{cle}', requirements: ['cle' => '[a-z0-9_]+'], methods: ['PUT'])]
    public function changerParametre(string $cle, Request $request): JsonResponse
    {
        $valeur = $this->lireJson($request)['valeur'] ?? null;
        if (!is_scalar($valeur) || trim((string) $valeur) === '' || mb_strlen((string) $valeur) > 255) {
            return $this->json(['erreur' => 'Valeur obligatoire (255 caracteres maximum).'], 422);
        }

        $parametre = $this->em->getRepository(ParametreGeneral::class)->findOneBy(['cle' => $cle]);
        if (!$parametre) {
            $parametre = (new ParametreGeneral())->setCle($cle);
            $this->em->persist($parametre);
        }
        $parametre->setValeur(trim((string) $valeur));
        $this->em->flush();

        return $this->json(['cle' => $cle, 'valeur' => $parametre->getValeur()]);
    }

    // ---------- Outils ----------

    private function remplirFaq(QuestionFAQ $faq, array $d): ?JsonResponse
    {
        $question = trim((string) ($d['question'] ?? ''));
        $reponse = trim((string) ($d['reponse'] ?? ''));
        if ($question === '' || mb_strlen($question) > 255 || $reponse === '') {
            return $this->json(['erreur' => 'Question (255 max) et reponse obligatoires.'], 422);
        }
        $faq->setQuestion($question)->setReponse($reponse)->setOrdre((int) ($d['ordre'] ?? 0));

        return null;
    }

    private function remplirPhoto(PhotoGalerie $photo, array $d): ?JsonResponse
    {
        $chemin = trim((string) ($d['chemin'] ?? ''));
        $categorie = CategorieMedia::tryFrom((string) ($d['categorie'] ?? ''));
        $legende = trim((string) ($d['legende'] ?? ''));

        if ($chemin === '' || mb_strlen($chemin) > 255) {
            return $this->json(['erreur' => 'Chemin de l\'image obligatoire (255 max).'], 422);
        }
        if (!$categorie) {
            return $this->json(['erreur' => 'Categorie invalide.'], 422);
        }
        if (mb_strlen($legende) > 150) {
            return $this->json(['erreur' => 'Legende trop longue (150 max).'], 422);
        }
        $photo->setChemin($chemin)
            ->setLegende($legende !== '' ? $legende : null)
            ->setCategorie($categorie)
            ->setOrdre((int) ($d['ordre'] ?? 0));

        return null;
    }
}
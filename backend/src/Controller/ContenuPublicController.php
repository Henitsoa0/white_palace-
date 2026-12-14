<?php

namespace App\Controller;

use App\Entity\MessageContact;
use App\Entity\PageContenu;
use App\Entity\PhotoGalerie;
use App\Entity\QuestionFAQ;
use App\Enum\CategorieMedia;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api')]
class ContenuPublicController extends AbstractController
{
    use LectureTrait;

    public function __construct(private EntityManagerInterface $em)
    {
    }

    #[Route('/faq', methods: ['GET'])]
    public function faq(): JsonResponse
    {
        $questions = $this->em->getRepository(QuestionFAQ::class)->findBy([], ['ordre' => 'ASC']);

        return $this->json(array_map(fn (QuestionFAQ $q) => [
            'id' => $q->getId(),
            'question' => $q->getQuestion(),
            'reponse' => $q->getReponse(),
        ], $questions));
    }

    #[Route('/pages', methods: ['GET'])]
    public function pages(): JsonResponse
    {
        $pages = $this->em->getRepository(PageContenu::class)->findBy([], ['titre' => 'ASC']);

        return $this->json(array_map(fn (PageContenu $p) => ['slug' => $p->getSlug(), 'titre' => $p->getTitre()], $pages));
    }

    #[Route('/pages/{slug}', requirements: ['slug' => '[a-z0-9-]+'], methods: ['GET'])]
    public function page(string $slug): JsonResponse
    {
        $page = $this->em->getRepository(PageContenu::class)->findOneBy(['slug' => $slug]);
        if (!$page) {
            return $this->json(['erreur' => 'Page introuvable.'], 404);
        }

        return $this->json(['slug' => $page->getSlug(), 'titre' => $page->getTitre(), 'contenu' => $page->getContenu()]);
    }

    #[Route('/galerie', methods: ['GET'])]
    public function galerie(Request $request): JsonResponse
    {
        $criteres = [];
        $brut = $request->query->get('categorie');
        if ($brut) {
            $categorie = CategorieMedia::tryFrom((string) $brut);
            if (!$categorie) {
                return $this->json(['erreur' => 'Categorie invalide.'], 422);
            }
            $criteres['categorie'] = $categorie;
        }

        $photos = $this->em->getRepository(PhotoGalerie::class)->findBy($criteres, ['ordre' => 'ASC']);

        return $this->json(array_map(fn (PhotoGalerie $p) => [
            'id' => $p->getId(),
            'chemin' => $p->getChemin(),
            'legende' => $p->getLegende(),
            'categorie' => $p->getCategorie()?->value,
        ], $photos));
    }

    #[Route('/contact', methods: ['POST'])]
    public function contact(Request $request): JsonResponse
    {
        $d = $this->lireJson($request);
        $nom = trim((string) ($d['nom'] ?? ''));
        $email = trim((string) ($d['email'] ?? ''));
        $sujet = trim((string) ($d['sujet'] ?? ''));
        $texte = trim((string) ($d['message'] ?? ''));

        if ($nom === '' || mb_strlen($nom) > 100) {
            return $this->json(['erreur' => 'Nom obligatoire (100 caracteres maximum).'], 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 180) {
            return $this->json(['erreur' => 'Adresse e-mail invalide.'], 422);
        }
        if (mb_strlen($sujet) > 150) {
            return $this->json(['erreur' => 'Sujet trop long (150 caracteres maximum).'], 422);
        }
        if (mb_strlen($texte) < 10 || mb_strlen($texte) > 3000) {
            return $this->json(['erreur' => 'Le message doit contenir entre 10 et 3000 caracteres.'], 422);
        }

        $message = new MessageContact();
        $message->setNom($nom)->setEmail($email)->setSujet($sujet !== '' ? $sujet : null)->setMessage($texte);
        $this->em->persist($message);
        $this->em->flush();

        return $this->json(['message' => 'Votre message a bien ete envoye.'], 201);
    }
}
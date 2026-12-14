<?php

namespace App\Controller;

use App\Entity\CategoriePlat;
use App\Entity\CreneauService;
use App\Entity\MenuPDF;
use App\Entity\Plat;
use App\Enum\ServiceRestaurant;
use App\Service\ReservationTableService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/restaurant')]
class RestaurantController extends AbstractController
{
    use LectureTrait;

    public function __construct(private EntityManagerInterface $em)
    {
    }

    #[Route('/carte', methods: ['GET'])]
    public function carte(): JsonResponse
    {
        $resultat = [];
        foreach ($this->em->getRepository(CategoriePlat::class)->findBy([], ['ordre' => 'ASC']) as $categorie) {
            $plats = $this->em->getRepository(Plat::class)->findBy(
                ['categorie' => $categorie, 'actif' => true],
                ['nom' => 'ASC']
            );
            if (!$plats) {
                continue;
            }
            $resultat[] = [
                'id' => $categorie->getId(),
                'nom' => $categorie->getNom(),
                'plats' => array_map(fn (Plat $p) => [
                    'id' => $p->getId(),
                    'nom' => $p->getNom(),
                    'description' => $p->getDescription(),
                    'prix' => (float) $p->getPrix(),
                    'recommande' => $p->isRecommande(),
                    'image' => $p->getImage(),
                ], $plats),
            ];
        }

        return $this->json($resultat);
    }

    #[Route('/menu-pdf', methods: ['GET'])]
    public function menuPdf(): JsonResponse
    {
        $menu = $this->em->getRepository(MenuPDF::class)->findOneBy(['actif' => true], ['dateMiseAJour' => 'DESC']);
        if (!$menu) {
            return $this->json(null);
        }

        return $this->json([
            'titre' => $menu->getTitre(),
            'url' => '/uploads/menus/'.$menu->getFichier(),
            'dateMiseAJour' => $menu->getDateMiseAJour()->format('Y-m-d H:i:s'),
        ]);
    }

    #[Route('/creneaux', methods: ['GET'])]
    public function creneaux(): JsonResponse
    {
        $creneaux = $this->em->getRepository(CreneauService::class)->findBy([], ['id' => 'ASC']);

        return $this->json(array_map(fn (CreneauService $c) => [
            'id' => $c->getId(),
            'service' => $c->getService()?->value,
            'heureOuverture' => $c->getHeureOuverture()->format('H:i'),
            'heureFermeture' => $c->getHeureFermeture()->format('H:i'),
            'capaciteMax' => $c->getCapaciteMax(),
        ], $creneaux));
    }

    #[Route('/disponibilites', methods: ['GET'])]
    public function disponibilites(Request $request, ReservationTableService $service): JsonResponse
    {
        $date = $this->lireDate($request->query->get('date'));
        $serviceResto = ServiceRestaurant::tryFrom((string) $request->query->get('service', ''));
        if (!$date || !$serviceResto) {
            return $this->json(['erreur' => 'Parametres attendus : date (AAAA-MM-JJ) et service (DEJEUNER ou DINER).'], 422);
        }

        $creneau = $service->creneauPour($serviceResto);
        if (!$creneau) {
            return $this->json(['erreur' => 'Ce service n\'est pas propose.'], 404);
        }

        return $this->json([
            'date' => $date->format('Y-m-d'),
            'service' => $serviceResto->value,
            'capaciteMax' => $creneau->getCapaciteMax(),
            'placesRestantes' => $service->placesRestantes($creneau, $date),
        ]);
    }
}
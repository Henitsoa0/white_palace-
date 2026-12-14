<?php

namespace App\Controller;

use App\Entity\Chambre;
use App\Entity\TypeChambre;
use App\Repository\ChambreRepository;
use App\Repository\TypeChambreRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

class ChambreController extends AbstractController
{
    #[Route('/api/chambres/disponibles', methods: ['GET'])]
    #[Route('/api/chambres', methods: ['GET'])]
    public function liste(Request $request, ChambreRepository $repository): JsonResponse
    {
        [$arrivee, $depart, $erreur] = $this->lirePeriode($request);
        if ($erreur) {
            return $this->json(['erreur' => $erreur], 422);
        }

        $personnes = (int) $request->query->get('personnes', 0);
        $typeId = (int) $request->query->get('type', 0);

        $chambres = $repository->rechercher($arrivee, $depart, $personnes ?: null, $typeId ?: null);
        $nuits = ($arrivee && $depart) ? (int) $arrivee->diff($depart)->days : null;

        return $this->json(array_map(fn (Chambre $c) => $this->versTableau($c, $nuits), $chambres));
    }

    #[Route('/api/chambres/types', methods: ['GET'])]
    public function types(Request $request, ChambreRepository $repository, TypeChambreRepository $typesRepository): JsonResponse
    {
        [$arrivee, $depart, $erreur] = $this->lirePeriode($request);
        if ($erreur) {
            return $this->json(['erreur' => $erreur], 422);
        }
        $personnes = (int) $request->query->get('personnes', 0);

        $resultat = [];
        foreach ($typesRepository->findBy([], ['id' => 'ASC']) as $type) {
            $donnees = $this->versTableauType($type, $repository, $arrivee, $depart, $personnes ?: null);
            if ($donnees !== null) {
                $resultat[] = $donnees;
            }
        }

        return $this->json($resultat);
    }

    #[Route('/api/chambres/types/{id}', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function detailType(TypeChambre $type, Request $request, ChambreRepository $repository): JsonResponse
    {
        [$arrivee, $depart, $erreur] = $this->lirePeriode($request);
        if ($erreur) {
            return $this->json(['erreur' => $erreur], 422);
        }
        $personnes = (int) $request->query->get('personnes', 0);

        $donnees = $this->versTableauType($type, $repository, $arrivee, $depart, $personnes ?: null);
        if ($donnees === null) {
            return $this->json(['erreur' => 'Type de chambre introuvable.'], 404);
        }

        return $this->json($donnees);
    }

    #[Route('/api/chambres/{id}', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function detail(Chambre $chambre): JsonResponse
    {
        return $this->json($this->versTableau($chambre, null));
    }

    /**
     * @return array{0: ?\DateTimeImmutable, 1: ?\DateTimeImmutable, 2: ?string}
     */
    private function lirePeriode(Request $request): array
    {
        $arrivee = $this->lireDate($request->query->get('arrivee'));
        $depart = $this->lireDate($request->query->get('depart'));

        if (($request->query->has('arrivee') || $request->query->has('depart')) && (!$arrivee || !$depart)) {
            return [null, null, 'Dates invalides. Format attendu : AAAA-MM-JJ.'];
        }
        if ($arrivee && $depart && $depart <= $arrivee) {
            return [null, null, 'La date de depart doit etre apres la date d\'arrivee.'];
        }

        return [$arrivee, $depart, null];
    }

    private function lireDate(?string $valeur): ?\DateTimeImmutable
    {
        if (!$valeur) {
            return null;
        }
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $valeur);

        return ($date && $date->format('Y-m-d') === $valeur) ? $date : null;
    }

    private function versTableau(Chambre $c, ?int $nuits): array
    {
        $donnees = [
            'id' => $c->getId(),
            'numero' => $c->getNumero(),
            'nom' => $c->getNom(),
            'capacite' => $c->getCapacite(),
            'superficie' => $c->getSuperficie() !== null ? (float) $c->getSuperficie() : null,
            'vue' => $c->getVue(),
            'prixNuit' => (float) $c->getPrixNuit(),
            'statut' => $c->getStatut()?->value,
            'type' => [
                'id' => $c->getTypeChambre()->getId(),
                'libelle' => $c->getTypeChambre()->getLibelle(),
            ],
            'equipements' => array_map(
                fn ($e) => ['id' => $e->getId(), 'libelle' => $e->getLibelle(), 'icone' => $e->getIcone()],
                $c->getEquipements()->toArray()
            ),
            'photos' => array_map(
                fn ($p) => $p->getUrl(),
                $c->getPhotos()->toArray()
            ),
        ];

        if ($nuits !== null) {
            $donnees['nuits'] = $nuits;
            $donnees['totalSansTaxes'] = round($nuits * (float) $c->getPrixNuit(), 2);
        }

        return $donnees;
    }

    /**
     * Un type de chambre vu par le client : infos communes + disponibilite sur la periode demandee.
     * "chambreId" est une chambre libre de ce type, a utiliser pour reserver.
     */
    private function versTableauType(
        TypeChambre $type,
        ChambreRepository $repository,
        ?\DateTimeImmutable $arrivee,
        ?\DateTimeImmutable $depart,
        ?int $personnes,
    ): ?array {
        $toutes = $repository->rechercher(null, null, null, $type->getId());
        if (!$toutes) {
            return null; // type sans chambre : rien a proposer
        }
        $libresPourDates = $repository->rechercher($arrivee, $depart, null, $type->getId());
        $libres = $repository->rechercher($arrivee, $depart, $personnes, $type->getId());

        $reference = $toutes[0];
        $prixMin = min(array_map(fn (Chambre $c) => (float) $c->getPrixNuit(), $toutes));
        $capaciteMax = max(array_map(fn (Chambre $c) => (int) $c->getCapacite(), $toutes));

        $photos = $reference->getPhotos()->toArray();
        usort($photos, fn ($a, $b) => $a->getOrdre() <=> $b->getOrdre());

        $equipements = [];
        foreach ($toutes as $chambre) {
            foreach ($chambre->getEquipements() as $e) {
                $equipements[$e->getId()] ??= ['id' => $e->getId(), 'libelle' => $e->getLibelle(), 'icone' => $e->getIcone()];
            }
        }

        $donnees = [
            'id' => $type->getId(),
            'libelle' => $type->getLibelle(),
            'description' => $type->getDescription(),
            'capacite' => $capaciteMax,
            'superficie' => $reference->getSuperficie() !== null ? (float) $reference->getSuperficie() : null,
            'vue' => $reference->getVue(),
            'prixNuit' => $prixMin,
            'photos' => array_map(fn ($p) => $p->getUrl(), $photos),
            'equipements' => array_values($equipements),
            'nombreChambres' => count($toutes),
            'chambresLibresPourDates' => count($libresPourDates),
            'disponibles' => count($libres),
            'chambreId' => $libres ? $libres[0]->getId() : null,
        ];

        if ($arrivee && $depart) {
            $nuits = (int) $arrivee->diff($depart)->days;
            $donnees['nuits'] = $nuits;
            $donnees['totalSansTaxes'] = round($nuits * $prixMin, 2);
        }

        return $donnees;
    }
}
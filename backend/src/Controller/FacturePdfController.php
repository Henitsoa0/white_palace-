<?php

namespace App\Controller;

use App\Entity\Facture;
use App\Service\FacturePdfService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

class FacturePdfController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $em,
        private FacturePdfService $pdf,
    ) {
    }

    #[Route('/api/client/factures/{id}/pdf', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function pourClient(int $id): Response
    {
        $facture = $this->em->getRepository(Facture::class)->find($id);
        $proprietaire = $facture?->getPaiement()?->getReservation()?->getClient();

        if (!$facture || !$proprietaire || $proprietaire->getId() !== $this->getUser()->getId()) {
            return new JsonResponse(['erreur' => 'Facture introuvable.'], 404);
        }

        return $this->envoyer($facture);
    }

    #[Route('/api/staff/factures/{id}/pdf', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function pourPersonnel(int $id): Response
    {
        $facture = $this->em->getRepository(Facture::class)->find($id);

        return $facture ? $this->envoyer($facture) : new JsonResponse(['erreur' => 'Facture introuvable.'], 404);
    }

    private function envoyer(Facture $facture): Response
    {
        return new Response($this->pdf->obtenir($facture), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="'.$facture->getNumero().'.pdf"',
        ]);
    }
}
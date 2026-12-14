<?php

namespace App\Command;

use App\Entity\PhotoGalerie;
use App\Entity\QuestionFAQ;
use App\Enum\CategorieMedia;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

/**
 * Place en base les photos de la galerie et la FAQ qui étaient écrites dans le front.
 * Une table qui contient déjà des lignes n'est pas touchée : l'administrateur garde la main.
 */
#[AsCommand(name: 'app:importer-contenu', description: 'Importe la galerie et la FAQ initiales (si les tables sont vides)')]
class ImporterContenuCommand extends Command
{
    /** [légende, fichier du dossier public/nouvelles_photos, mot-clé de la catégorie] */
    private const PHOTOS = [
        ['Façade du White Palace', 'fascade_1.jpg', 'EXTERIEUR'],
        ['Réception et salon', 'accueil_1.jpg', 'ESPA'],
        ['Vue panoramique depuis le Rooftop', 'vue_sur_tana.jpg', 'EXTERIEUR'],
        ['Chambre de luxe', 'chambre_lit_1.jpg', 'CHAMBRE'],
        ['Espace salon privatif', 'chambre_sallon_4.jpg', 'CHAMBRE'],
        ['Coin détente sur le Rooftop', 'terrasse_1.jpg', 'EXTERIEUR'],
        ['Salle de restaurant élégante', 'plat_carpaccio.jpg', 'RESTAURANT'],
        ['Gâteau Opéra par notre Pâtissier', 'gateau_2.jpg', 'RESTAURANT'],
        ['Desserts personnalisés', 'gateau_3.jpg', 'RESTAURANT'],
        ['Menu et suggestions du jour', 'plat_poisson.jpg', 'RESTAURANT'],
        ['Salon Paradis du Bien-Être', 'salle_massage.jpg', 'ESPA'],
        ['Salle de sport et remise en forme', 'salle_sport.jpg', 'ESPA'],
        ['Récupération et soins', 'salle_recuperation_sport.jpg', 'ESPA'],
        ['La vitrine d\'artisanat local', 'vitrine_vetiver.jpg', 'ESPA'],
        ['Notre Équipe dévouée', 'equipe_employé.jpg', 'ESPA'],
    ];

    private const FAQ = [
        ['Comment effectuer une réservation ?', 'Vous pouvez réserver directement en ligne sur notre site en cliquant sur le bouton « Réserver », par téléphone au +261 32 07 669 98, ou en nous écrivant à whitepalacetana@gmail.com. Une confirmation immédiate vous sera envoyée.'],
        ['Quels sont les moyens de paiement acceptés ?', 'Nous acceptons les cartes bancaires internationales (Visa, MasterCard), les espèces (Ariary, Euros, Dollars au taux du jour) ainsi que le Mobile Money (Mvola, Orange Money, Airtel Money).'],
        ['L\'hôtel propose-t-il un service de transfert ?', 'Oui, nous mettons à votre disposition une navette privée pour vos transferts entre l\'Aéroport International d\'Ivato et l\'hôtel (environ 15 minutes de trajet). Il suffit de nous communiquer vos détails de vol lors de la réservation.'],
        ['Y a-t-il une connexion Wi-Fi ?', 'Une connexion Wi-Fi haut débit et sécurisée est disponible gratuitement et en illimité dans toutes les chambres ainsi que dans l\'ensemble des espaces communs de l\'établissement.'],
        ['Les animaux de compagnie sont-ils acceptés ?', 'Les petits animaux de compagnie propres et bien éduqués sont acceptés sur demande préalable auprès de notre équipe lors de la réservation de votre chambre.'],
    ];

    public function __construct(private EntityManagerInterface $em)
    {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);

        if ($this->em->getRepository(PhotoGalerie::class)->count([]) === 0) {
            foreach (self::PHOTOS as $rang => [$legende, $fichier, $motCle]) {
                $this->em->persist(
                    (new PhotoGalerie())
                        ->setChemin('/nouvelles_photos/'.$fichier)
                        ->setLegende($legende)
                        ->setCategorie($this->categorie($motCle))
                        ->setOrdre($rang + 1)
                );
            }
            $io->success(count(self::PHOTOS).' photos ajoutées à la galerie.');
        } else {
            $io->note('La galerie contient déjà des photos : rien n\'a été modifié.');
        }

        if ($this->em->getRepository(QuestionFAQ::class)->count([]) === 0) {
            foreach (self::FAQ as $rang => [$question, $reponse]) {
                $q = new QuestionFAQ();
                $q->setQuestion($question);
                $q->setReponse($reponse);
                $q->setOrdre($rang + 1);
                $this->em->persist($q);
            }
            $io->success(count(self::FAQ).' questions ajoutées à la FAQ.');
        } else {
            $io->note('La FAQ contient déjà des questions : rien n\'a été modifié.');
        }

        $this->em->flush();

        return Command::SUCCESS;
    }

    /** Retrouve la catégorie dont le nom contient le mot-clé (CHAMBRE, RESTAURANT, EXTERIEUR, ESPA). */
    private function categorie(string $motCle): CategorieMedia
    {
        foreach (CategorieMedia::cases() as $cas) {
            if (str_contains($cas->name, $motCle)) {
                return $cas;
            }
        }

        throw new \LogicException(sprintf('Aucune catégorie de média ne contient « %s ».', $motCle));
    }
}
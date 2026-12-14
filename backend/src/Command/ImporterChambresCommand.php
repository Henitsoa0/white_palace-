<?php

namespace App\Command;

use App\Entity\Chambre;
use App\Entity\Equipement;
use App\Entity\PhotoChambre;
use App\Entity\TypeChambre;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

#[AsCommand(
    name: 'app:importer-chambres',
    description: 'Cree ou met a jour les types de chambres, les chambres, leurs equipements et leurs photos.',
)]
class ImporterChambresCommand extends Command
{
    /** Nombre de chambres physiques creees pour chaque type. */
    private const CHAMBRES_PAR_TYPE = 3;

    /** cle => [libelle, icone] ; l'icone correspond a celles du front. */
    private const EQUIPEMENTS = [
        'wifi' => ['Wi-Fi gratuit', 'wifi'],
        'tv' => ['Télévision écran plat', 'tv'],
        'minibar' => ['Mini bar', 'minibar'],
        'clim' => ['Climatisation', 'ac'],
        'coffre' => ['Coffre-fort', 'safe'],
        'sdb' => ['Salle de bain privée', 'bath'],
        'petitdej' => ['Petit déjeuner inclus', 'breakfast'],
        'reception' => ['Réception ouverte 24h/24', 'reception'],
        'concierge' => ['Service de concierge gratuit', 'concierge'],
        'securite' => ['Sécurité 24h/24', 'security'],
        'cuisine' => ['Kitchenette équipée', 'kitchen'],
        'salon' => ['Espace salon', 'salon'],
        'pmr' => ['Aménagements PMR', 'pmr'],
        // Types de lit : affiches comme equipements (icone "bed")
        'lit_simple' => ['1 lit simple', 'bed'],
        'lit_double' => ['1 lit double', 'bed'],
        'lit_twin' => ['2 lits séparés', 'bed'],
        'lit_famille' => ['1 lit double + lit(s) simple(s)', 'bed'],
        'lit_king' => ['1 lit King Size', 'bed'],
    ];

    private const TYPES = [
        [
            'libelle' => 'Chambre Single',
            'description' => "Chambre cosy et fonctionnelle pour voyageur solo. Chambre conçue pour les voyageurs seuls ou en déplacement professionnel. Alliant praticité et confort, elle offre un lit de qualité supérieure, un espace bureau et une salle de bain moderne privative.",
            'prix' => 135000, 'capacite' => 1, 'surface' => 18, 'vue' => 'Vue cour',
            'photos' => ['/nouvelles_photos/chambre_lit_1.jpg', '/nouvelles_photos/chambre_lit_5.jpg', '/nouvelles_photos/coin_détente_1.jpg', '/nouvelles_photos/chambre_sallon_3.jpg'],
            'equipements' => ['lit_simple', 'wifi', 'tv', 'minibar', 'clim', 'coffre', 'sdb', 'petitdej', 'reception', 'securite'],
        ],
        [
            'libelle' => 'Chambre Double',
            'description' => "Chambre chaleureuse et lumineuse, idéale pour un séjour à deux. Idéale pour un séjour en couple ou entre amis, la chambre double allie confort moderne et ambiance chaleureuse. Profitez d'un espace spacieux, d'une literie de qualité et de toutes les commodités nécessaires pour un séjour agréable.",
            'prix' => 145000, 'capacite' => 2, 'surface' => 24, 'vue' => 'Vue cour',
            'photos' => ['/nouvelles_photos/chambre_lit_2.jpg', '/nouvelles_photos/chambre_de_fond.jpg', '/nouvelles_photos/chambre_sallon_1.jpg', '/nouvelles_photos/chambre_sallon_2.jpg'],
            'equipements' => ['lit_double', 'wifi', 'tv', 'minibar', 'clim', 'coffre', 'sdb', 'petitdej', 'reception', 'concierge', 'securite'],
        ],
        [
            'libelle' => 'Chambre Twin',
            'description' => "Chambre avec deux lits séparés, parfaite pour amis ou collègues. Parfaite pour des collègues ou amis souhaitant partager une chambre tout en préservant leur confort personnel grâce à deux lits séparés avec literie de luxe.",
            'prix' => 135000, 'capacite' => 2, 'surface' => 22, 'vue' => 'Vue ville',
            'photos' => ['/nouvelles_photos/chambre_lit_3.jpg', '/nouvelles_photos/chambre_lit_5.jpg', '/nouvelles_photos/chambre_sallon_3.jpg'],
            'equipements' => ['lit_twin', 'wifi', 'tv', 'minibar', 'clim', 'coffre', 'sdb', 'petitdej', 'reception', 'securite'],
        ],
        [
            'libelle' => 'Chambre Familiale',
            'description' => "Idéal pour les familles, un espace confortable et chaleureux au calme. Conçue pour accueillir les familles dans les meilleures conditions. Un grand espace de vie, plusieurs couchages douillets et un agencement pensé pour le bien-être de chacun.",
            'prix' => 175000, 'capacite' => 4, 'surface' => 35, 'vue' => 'Vue cour',
            'photos' => ['/nouvelles_photos/chambre_lit_4.jpg', '/nouvelles_photos/chambre_sallon_4.jpg', '/nouvelles_photos/chambre_sallon_2.jpg', '/nouvelles_photos/coin_détente_1.jpg'],
            'equipements' => ['lit_famille', 'wifi', 'tv', 'minibar', 'clim', 'coffre', 'sdb', 'salon', 'petitdej', 'reception', 'securite'],
        ],
        [
            'libelle' => 'Chambre PMR',
            'description' => "Chambre spécialement aménagée pour les personnes à mobilité réduite. Cette chambre spacieuse est spécialement conçue et aménagée pour offrir un confort maximal et une accessibilité totale aux personnes à mobilité réduite. Salle d'eau adaptée et aménagements spécifiques.",
            'prix' => 180000, 'capacite' => 2, 'surface' => 40, 'vue' => 'Vue ville',
            'photos' => ['/nouvelles_photos/chambre_lit_5.jpg'],
            'equipements' => ['petitdej', 'wifi', 'pmr', 'tv', 'reception', 'securite'],
        ],
        [
            'libelle' => 'Chambre avec cuisine',
            'description' => "Chambre double équipée d'une kitchenette pour plus d'indépendance. La chambre idéale pour ceux qui aiment leur indépendance tout en bénéficiant des services de l'hôtel. Elle comprend une cuisine fonctionnelle et un espace repas intimiste.",
            'prix' => 200000, 'capacite' => 2, 'surface' => 50, 'vue' => 'Vue ville',
            'photos' => ['/nouvelles_photos/chambre_sallon_2.jpg', '/nouvelles_photos/chambre_lit_3.jpg', '/nouvelles_photos/chambre_de_fond.jpg'],
            'equipements' => ['lit_double', 'petitdej', 'wifi', 'cuisine', 'tv', 'reception', 'concierge'],
        ],
        [
            'libelle' => 'Appartement',
            'description' => "Appartement spacieux offrant toute l'indépendance nécessaire pour vos séjours prolongés. Un appartement élégant et entièrement aménagé, parfait pour les séjours en famille ou d'affaires prolongés. Espace généreux avec salon indépendant, alliant le confort de l'hôtel à l'intimité d'un chez-soi.",
            'prix' => 200000, 'capacite' => 4, 'surface' => 60, 'vue' => 'Vue panoramique',
            'photos' => ['/nouvelles_photos/chambre_sallon_4.jpg', '/nouvelles_photos/chambre_lit_2.jpg', '/nouvelles_photos/coin_détente_2.jpg'],
            'equipements' => ['petitdej', 'wifi', 'tv', 'salon', 'reception', 'securite'],
        ],
        [
            'libelle' => 'Chambre Luxe',
            'description' => "Chambre de luxe spacieuse, idéale pour un séjour tout en élégance et sérénité. Le summum du raffinement au White Palace. Finitions soignées, literie premium King Size, coin salon privatif et vue panoramique imprenable sur la ville.",
            'prix' => 250000, 'capacite' => 2, 'surface' => 42, 'vue' => 'Vue ville',
            'photos' => ['/nouvelles_photos/chambre_de_fond.jpg', '/nouvelles_photos/chambre_lit_2.jpg', '/nouvelles_photos/chambre_sallon_1.jpg', '/nouvelles_photos/terrasse_1.jpg'],
            'equipements' => ['lit_king', 'wifi', 'tv', 'minibar', 'clim', 'coffre', 'sdb', 'salon', 'petitdej', 'reception', 'concierge', 'securite'],
        ],
    ];

    public function __construct(private EntityManagerInterface $em)
    {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);

        // --- Equipements ---
        $equipements = [];
        foreach (self::EQUIPEMENTS as $cle => [$libelle, $icone]) {
            $e = $this->em->getRepository(Equipement::class)->findOneBy(['libelle' => $libelle]) ?? new Equipement();
            $e->setLibelle($libelle)->setIcone($icone);
            $this->em->persist($e);
            $equipements[$cle] = $e;
        }

        // --- Types et chambres ---
        $numeros = [];
        $libellesTypes = [];
        $nbChambres = 0;

        foreach (self::TYPES as $index => $d) {
            $rang = $index + 1;

            $type = $this->em->getRepository(TypeChambre::class)->findOneBy(['libelle' => $d['libelle']]) ?? new TypeChambre();
            $type->setLibelle($d['libelle'])->setDescription($d['description']);
            $this->em->persist($type);
            $libellesTypes[] = $d['libelle'];

            for ($i = 1; $i <= self::CHAMBRES_PAR_TYPE; ++$i) {
                $numero = (string) ($rang * 100 + $i);
                $numeros[] = $numero;

                $chambre = $this->em->getRepository(Chambre::class)->findOneBy(['numero' => $numero]) ?? new Chambre();
                $chambre->setNumero($numero)
                    ->setNom($d['libelle'].' '.$numero)
                    ->setCapacite($d['capacite'])
                    ->setSuperficie(number_format($d['surface'], 2, '.', ''))
                    ->setVue($d['vue'])
                    ->setPrixNuit(number_format($d['prix'], 2, '.', ''))
                    ->setTypeChambre($type);

                foreach ($chambre->getEquipements()->toArray() as $ancien) {
                    $chambre->removeEquipement($ancien);
                }
                foreach ($d['equipements'] as $cle) {
                    $chambre->addEquipement($equipements[$cle]);
                }

                foreach ($chambre->getPhotos()->toArray() as $ancienne) {
                    $chambre->removePhoto($ancienne); // orphanRemoval la supprime de la base
                }
                foreach ($d['photos'] as $position => $url) {
                    $photo = new PhotoChambre();
                    $photo->setUrl($url)->setOrdre($position + 1);
                    $chambre->addPhoto($photo);
                    $this->em->persist($photo);
                }

                $this->em->persist($chambre);
                ++$nbChambres;
            }

            // Flush type par type : les identifiants suivent ainsi l'ordre de la liste.
            $this->em->flush();
        }

        // --- Nettoyage des anciennes donnees de demonstration ---
        $retirees = 0;
        $gardees = [];
        foreach ($this->em->getRepository(Chambre::class)->findAll() as $chambre) {
            if (in_array($chambre->getNumero(), $numeros, true)) {
                continue;
            }
            if ($chambre->getReservations()->count() > 0) {
                $gardees[] = $chambre->getNumero();
                continue;
            }
            $this->em->remove($chambre);
            ++$retirees;
        }
        $this->em->flush();

        foreach ($this->em->getRepository(TypeChambre::class)->findAll() as $type) {
            if (in_array($type->getLibelle(), $libellesTypes, true)) {
                continue;
            }
            if ($this->em->getRepository(Chambre::class)->count(['typeChambre' => $type]) === 0) {
                $this->em->remove($type);
            }
        }
        $this->em->flush();

        $orphelins = $this->em->createQuery(
            'SELECT e FROM App\Entity\Equipement e WHERE e.id NOT IN (SELECT e2.id FROM App\Entity\Chambre c JOIN c.equipements e2)'
        )->getResult();
        foreach ($orphelins as $e) {
            $this->em->remove($e);
        }
        $this->em->flush();

        $io->success(sprintf('%d types, %d chambres importes ; %d anciennes chambres supprimees.', count(self::TYPES), $nbChambres, $retirees));
        if ($gardees) {
            $io->warning('Gardees car elles ont des reservations : '.implode(', ', $gardees));
        }

        return Command::SUCCESS;
    }
}
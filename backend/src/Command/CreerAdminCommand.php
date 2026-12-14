<?php

namespace App\Command;

use App\Entity\Personnel;
use App\Entity\Utilisateur;
use App\Enum\RolePersonnel;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

#[AsCommand(name: 'app:creer-admin', description: 'Cree un administrateur (ou reinitialise le mot de passe d\'un compte du personnel existant).')]
class CreerAdminCommand extends Command
{
    public function __construct(
        private EntityManagerInterface $em,
        private UserPasswordHasherInterface $hasher,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addArgument('email', InputArgument::REQUIRED, 'Adresse e-mail')
            ->addArgument('motDePasse', InputArgument::REQUIRED, 'Mot de passe (8 caracteres minimum)')
            ->addArgument('prenom', InputArgument::OPTIONAL, 'Prenom', 'Admin')
            ->addArgument('nom', InputArgument::OPTIONAL, 'Nom', 'White Palace');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $email = strtolower(trim((string) $input->getArgument('email')));
        $motDePasse = (string) $input->getArgument('motDePasse');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $io->error('Adresse e-mail invalide.');

            return Command::FAILURE;
        }
        if (mb_strlen($motDePasse) < 8) {
            $io->error('Le mot de passe doit contenir au moins 8 caracteres.');

            return Command::FAILURE;
        }

        $existant = $this->em->getRepository(Utilisateur::class)->findOneBy(['email' => $email]);
        if ($existant && !$existant instanceof Personnel) {
            $io->error('Cet e-mail appartient a un compte client : choisissez-en un autre.');

            return Command::FAILURE;
        }

        $admin = $existant ?? new Personnel();
        if (!$existant) {
            $admin->setNom((string) $input->getArgument('nom'))
                ->setPrenom((string) $input->getArgument('prenom'))
                ->setEmail($email);
        }
        $admin->setRole(RolePersonnel::ADMINISTRATEUR)->setActif(true);
        $admin->setMotDePasse($this->hasher->hashPassword($admin, $motDePasse));

        $this->em->persist($admin);
        $this->em->flush();

        $io->success(($existant ? 'Compte mis a jour : ' : 'Administrateur cree : ').$email);

        return Command::SUCCESS;
    }
}
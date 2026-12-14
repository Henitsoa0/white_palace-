<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261106062026 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

       public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE type_chambre CHANGE nom libelle VARCHAR(100) NOT NULL');
        $this->addSql('ALTER TABLE equipement CHANGE nom libelle VARCHAR(100) NOT NULL');
        $this->addSql('ALTER TABLE photo_chambre CHANGE chemin url VARCHAR(255) NOT NULL');
        // details (texte libre) n'est pas une "entite" : on le vide avant de changer le type de colonne
        $this->addSql('UPDATE journal_action SET details = NULL');
        $this->addSql('ALTER TABLE journal_action CHANGE details entite VARCHAR(100) DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE journal_action CHANGE entite details LONGTEXT DEFAULT NULL');
        $this->addSql('ALTER TABLE photo_chambre CHANGE url chemin VARCHAR(255) NOT NULL');
        $this->addSql('ALTER TABLE equipement CHANGE libelle nom VARCHAR(100) NOT NULL');
        $this->addSql('ALTER TABLE type_chambre CHANGE libelle nom VARCHAR(100) NOT NULL');
    }
}

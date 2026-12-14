<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261020080801 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE chambre (id INT AUTO_INCREMENT NOT NULL, numero VARCHAR(20) NOT NULL, nom VARCHAR(100) NOT NULL, capacite INT NOT NULL, superficie NUMERIC(6, 2) DEFAULT NULL, vue VARCHAR(100) DEFAULT NULL, prix_nuit NUMERIC(10, 2) NOT NULL, statut VARCHAR(255) NOT NULL, type_chambre_id INT NOT NULL, INDEX IDX_C509E4FF8614A971 (type_chambre_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE chambre_equipement (chambre_id INT NOT NULL, equipement_id INT NOT NULL, INDEX IDX_6128F7229B177F54 (chambre_id), INDEX IDX_6128F722806F0F5C (equipement_id), PRIMARY KEY (chambre_id, equipement_id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE equipement (id INT AUTO_INCREMENT NOT NULL, nom VARCHAR(100) NOT NULL, icone VARCHAR(50) DEFAULT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE photo_chambre (id INT AUTO_INCREMENT NOT NULL, chemin VARCHAR(255) NOT NULL, ordre INT NOT NULL, chambre_id INT NOT NULL, INDEX IDX_F0E9F3729B177F54 (chambre_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE type_chambre (id INT AUTO_INCREMENT NOT NULL, nom VARCHAR(100) NOT NULL, description LONGTEXT DEFAULT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE chambre ADD CONSTRAINT FK_C509E4FF8614A971 FOREIGN KEY (type_chambre_id) REFERENCES type_chambre (id)');
        $this->addSql('ALTER TABLE chambre_equipement ADD CONSTRAINT FK_6128F7229B177F54 FOREIGN KEY (chambre_id) REFERENCES chambre (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE chambre_equipement ADD CONSTRAINT FK_6128F722806F0F5C FOREIGN KEY (equipement_id) REFERENCES equipement (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE photo_chambre ADD CONSTRAINT FK_F0E9F3729B177F54 FOREIGN KEY (chambre_id) REFERENCES chambre (id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE chambre DROP FOREIGN KEY FK_C509E4FF8614A971');
        $this->addSql('ALTER TABLE chambre_equipement DROP FOREIGN KEY FK_6128F7229B177F54');
        $this->addSql('ALTER TABLE chambre_equipement DROP FOREIGN KEY FK_6128F722806F0F5C');
        $this->addSql('ALTER TABLE photo_chambre DROP FOREIGN KEY FK_F0E9F3729B177F54');
        $this->addSql('DROP TABLE chambre');
        $this->addSql('DROP TABLE chambre_equipement');
        $this->addSql('DROP TABLE equipement');
        $this->addSql('DROP TABLE photo_chambre');
        $this->addSql('DROP TABLE type_chambre');
    }
}

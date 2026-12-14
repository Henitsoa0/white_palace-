<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261020142021 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE categorie_plat (id INT AUTO_INCREMENT NOT NULL, nom VARCHAR(100) NOT NULL, ordre INT NOT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE creneau_service (id INT AUTO_INCREMENT NOT NULL, service VARCHAR(255) NOT NULL, heure_ouverture TIME NOT NULL, heure_fermeture TIME NOT NULL, capacite_max INT NOT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE menu_pdf (id INT AUTO_INCREMENT NOT NULL, titre VARCHAR(150) NOT NULL, fichier VARCHAR(255) NOT NULL, date_mise_ajour DATETIME NOT NULL, actif TINYINT NOT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE plat (id INT AUTO_INCREMENT NOT NULL, nom VARCHAR(150) NOT NULL, description LONGTEXT DEFAULT NULL, prix NUMERIC(10, 2) NOT NULL, actif TINYINT NOT NULL, image VARCHAR(255) DEFAULT NULL, categorie_id INT NOT NULL, INDEX IDX_2038A207BCF5E72D (categorie_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE reservation_table (id INT AUTO_INCREMENT NOT NULL, reference VARCHAR(20) NOT NULL, date DATE NOT NULL, heure TIME NOT NULL, nb_couverts INT NOT NULL, service VARCHAR(255) NOT NULL, emplacement VARCHAR(50) DEFAULT NULL, statut VARCHAR(255) NOT NULL, client_id INT NOT NULL, creneau_id INT NOT NULL, UNIQUE INDEX UNIQ_B5565FE1AEA34913 (reference), INDEX IDX_B5565FE119EB6921 (client_id), INDEX IDX_B5565FE17D0729A9 (creneau_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE plat ADD CONSTRAINT FK_2038A207BCF5E72D FOREIGN KEY (categorie_id) REFERENCES categorie_plat (id)');
        $this->addSql('ALTER TABLE reservation_table ADD CONSTRAINT FK_B5565FE119EB6921 FOREIGN KEY (client_id) REFERENCES utilisateur (id)');
        $this->addSql('ALTER TABLE reservation_table ADD CONSTRAINT FK_B5565FE17D0729A9 FOREIGN KEY (creneau_id) REFERENCES creneau_service (id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE plat DROP FOREIGN KEY FK_2038A207BCF5E72D');
        $this->addSql('ALTER TABLE reservation_table DROP FOREIGN KEY FK_B5565FE119EB6921');
        $this->addSql('ALTER TABLE reservation_table DROP FOREIGN KEY FK_B5565FE17D0729A9');
        $this->addSql('DROP TABLE categorie_plat');
        $this->addSql('DROP TABLE creneau_service');
        $this->addSql('DROP TABLE menu_pdf');
        $this->addSql('DROP TABLE plat');
        $this->addSql('DROP TABLE reservation_table');
    }
}

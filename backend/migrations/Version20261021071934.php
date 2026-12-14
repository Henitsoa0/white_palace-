<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261021071934 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE journal_action (id INT AUTO_INCREMENT NOT NULL, action VARCHAR(100) NOT NULL, details LONGTEXT DEFAULT NULL, date_action DATETIME NOT NULL, personnel_id INT NOT NULL, INDEX IDX_9C949E771C109075 (personnel_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE message_contact (id INT AUTO_INCREMENT NOT NULL, nom VARCHAR(100) NOT NULL, email VARCHAR(180) NOT NULL, sujet VARCHAR(150) DEFAULT NULL, message LONGTEXT NOT NULL, date_envoi DATETIME NOT NULL, statut VARCHAR(255) NOT NULL, traite_par_id INT DEFAULT NULL, INDEX IDX_DCEADC34167FABE8 (traite_par_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE page_contenu (id INT AUTO_INCREMENT NOT NULL, slug VARCHAR(100) NOT NULL, titre VARCHAR(150) NOT NULL, contenu LONGTEXT NOT NULL, UNIQUE INDEX UNIQ_73A2EBAA989D9B62 (slug), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE parametre_general (id INT AUTO_INCREMENT NOT NULL, cle VARCHAR(100) NOT NULL, valeur VARCHAR(255) NOT NULL, UNIQUE INDEX UNIQ_9A43FE341401D17 (cle), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE photo_galerie (id INT AUTO_INCREMENT NOT NULL, chemin VARCHAR(255) NOT NULL, legende VARCHAR(150) DEFAULT NULL, categorie VARCHAR(255) NOT NULL, ordre INT NOT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE question_faq (id INT AUTO_INCREMENT NOT NULL, question VARCHAR(255) NOT NULL, reponse LONGTEXT NOT NULL, ordre INT NOT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE journal_action ADD CONSTRAINT FK_9C949E771C109075 FOREIGN KEY (personnel_id) REFERENCES utilisateur (id)');
        $this->addSql('ALTER TABLE message_contact ADD CONSTRAINT FK_DCEADC34167FABE8 FOREIGN KEY (traite_par_id) REFERENCES utilisateur (id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE journal_action DROP FOREIGN KEY FK_9C949E771C109075');
        $this->addSql('ALTER TABLE message_contact DROP FOREIGN KEY FK_DCEADC34167FABE8');
        $this->addSql('DROP TABLE journal_action');
        $this->addSql('DROP TABLE message_contact');
        $this->addSql('DROP TABLE page_contenu');
        $this->addSql('DROP TABLE parametre_general');
        $this->addSql('DROP TABLE photo_galerie');
        $this->addSql('DROP TABLE question_faq');
    }
}

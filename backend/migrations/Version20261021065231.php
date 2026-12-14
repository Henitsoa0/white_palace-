<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261021065231 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE facture (id INT AUTO_INCREMENT NOT NULL, numero VARCHAR(30) NOT NULL, date_emission DATETIME NOT NULL, montant_total NUMERIC(10, 2) NOT NULL, fichier_pdf VARCHAR(255) DEFAULT NULL, paiement_id INT NOT NULL, UNIQUE INDEX UNIQ_FE866410F55AE19E (numero), UNIQUE INDEX UNIQ_FE8664102A4C4478 (paiement_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE paiement (id INT AUTO_INCREMENT NOT NULL, montant NUMERIC(10, 2) NOT NULL, type VARCHAR(255) NOT NULL, mode VARCHAR(255) NOT NULL, statut VARCHAR(255) NOT NULL, reference_passerelle VARCHAR(100) DEFAULT NULL, date_paiement DATE DEFAULT NULL, reservation_id INT DEFAULT NULL, reservation_table_id INT DEFAULT NULL, INDEX IDX_B1DC7A1EB83297E7 (reservation_id), INDEX IDX_B1DC7A1E714ACA48 (reservation_table_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE remboursement (id INT AUTO_INCREMENT NOT NULL, montant NUMERIC(10, 2) NOT NULL, motif LONGTEXT NOT NULL, date DATETIME NOT NULL, paiement_id INT NOT NULL, decide_par_id INT NOT NULL, INDEX IDX_C0C0D9EF2A4C4478 (paiement_id), INDEX IDX_C0C0D9EF2E54F2F1 (decide_par_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE facture ADD CONSTRAINT FK_FE8664102A4C4478 FOREIGN KEY (paiement_id) REFERENCES paiement (id)');
        $this->addSql('ALTER TABLE paiement ADD CONSTRAINT FK_B1DC7A1EB83297E7 FOREIGN KEY (reservation_id) REFERENCES reservation (id)');
        $this->addSql('ALTER TABLE paiement ADD CONSTRAINT FK_B1DC7A1E714ACA48 FOREIGN KEY (reservation_table_id) REFERENCES reservation_table (id)');
        $this->addSql('ALTER TABLE remboursement ADD CONSTRAINT FK_C0C0D9EF2A4C4478 FOREIGN KEY (paiement_id) REFERENCES paiement (id)');
        $this->addSql('ALTER TABLE remboursement ADD CONSTRAINT FK_C0C0D9EF2E54F2F1 FOREIGN KEY (decide_par_id) REFERENCES utilisateur (id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE facture DROP FOREIGN KEY FK_FE8664102A4C4478');
        $this->addSql('ALTER TABLE paiement DROP FOREIGN KEY FK_B1DC7A1EB83297E7');
        $this->addSql('ALTER TABLE paiement DROP FOREIGN KEY FK_B1DC7A1E714ACA48');
        $this->addSql('ALTER TABLE remboursement DROP FOREIGN KEY FK_C0C0D9EF2A4C4478');
        $this->addSql('ALTER TABLE remboursement DROP FOREIGN KEY FK_C0C0D9EF2E54F2F1');
        $this->addSql('DROP TABLE facture');
        $this->addSql('DROP TABLE paiement');
        $this->addSql('DROP TABLE remboursement');
    }
}

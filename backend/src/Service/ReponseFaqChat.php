<?php

namespace App\Service;

use App\Entity\QuestionFAQ;
use App\Repository\QuestionFAQRepository;

class ReponseFaqChat
{
    private const MOTS_IGNORES = [
        'a', 'au', 'aux', 'avec', 'ce', 'ces', 'dans', 'de', 'des', 'du', 'elle', 'en',
        'est', 'et', 'il', 'je', 'la', 'le', 'les', 'ma', 'mais', 'mon', 'ne', 'nos',
        'notre', 'nous', 'on', 'ou', 'par', 'pas', 'pour', 'que', 'quel', 'quelle',
        'quelles', 'quels', 'qui', 'se', 'son', 'sont', 'sur', 'un', 'une', 'vos',
        'votre', 'vous', 'y',
    ];

    public function __construct(private QuestionFAQRepository $questions)
    {
    }

    public function trouver(string $message): ?QuestionFAQ
    {
        $motsMessage = $this->motsUtiles($message);
        if ($motsMessage === []) {
            return null;
        }

        foreach ($this->questions->findBy([], ['ordre' => 'ASC']) as $question) {
            $motsQuestion = $this->motsUtiles((string) $question->getQuestion());
            if ($motsQuestion === []) {
                continue;
            }

            if (array_diff($motsQuestion, $motsMessage) === []) {
                return $question;
            }
        }

        return null;
    }

    /**
     * @return list<string>
     */
    private function motsUtiles(string $texte): array
    {
        $texte = mb_strtolower($texte, 'UTF-8');
        $sansAccents = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $texte);
        if ($sansAccents !== false) {
            $texte = $sansAccents;
        }

        $mots = preg_split('/[^a-z0-9]+/', $texte, -1, PREG_SPLIT_NO_EMPTY) ?: [];

        return array_values(array_unique(array_filter(
            $mots,
            static fn (string $mot): bool => strlen($mot) > 2 && !in_array($mot, self::MOTS_IGNORES, true),
        )));
    }
}

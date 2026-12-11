UPDATE `profile`
SET `directoryPublished` = 1
WHERE `directoryPublished` = 0
AND EXISTS (
    SELECT 1
    FROM `user`
    WHERE `user`.`id` = `profile`.`userId`
    AND length(trim(`user`.`name`)) > 0
)
AND (
    `isEpicsStudent` = 0
    OR (
        `isEpicsStudent` = 1
        AND length(trim(`major`)) > 0
        AND typeof(`graduationYear`) = 'integer'
        AND `graduationYear` BETWEEN 1900 AND 2100
    )
);
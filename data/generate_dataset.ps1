$ErrorActionPreference = "Stop"

function Get-RandomNormal {
    param(
        [double]$Mean,
        [double]$StdDev,
        [System.Random]$Random
    )

    $u1 = [Math]::Max($Random.NextDouble(), 1e-9)
    $u2 = [Math]::Max($Random.NextDouble(), 1e-9)
    $mag = [Math]::Sqrt(-2.0 * [Math]::Log($u1))
    $z0 = $mag * [Math]::Cos(2.0 * [Math]::PI * $u2)
    return $Mean + $StdDev * $z0
}

function Clamp {
    param(
        [double]$Value,
        [double]$Min,
        [double]$Max
    )

    return [Math]::Min([Math]::Max($Value, $Min), $Max)
}

$neighborhoods = @(
    @{ Name = "Downtown Core"; Premium = 130000; Transit = 1.2; School = 8.1; Crime = 4.8; Income = 118000 },
    @{ Name = "Riverside"; Premium = 98000; Transit = 2.5; School = 8.8; Crime = 2.6; Income = 126000 },
    @{ Name = "Greenfield"; Premium = 62000; Transit = 5.8; School = 7.9; Crime = 3.4; Income = 96000 },
    @{ Name = "Hillcrest"; Premium = 82000; Transit = 4.2; School = 9.2; Crime = 2.1; Income = 134000 },
    @{ Name = "Sunset Park"; Premium = 41000; Transit = 6.4; School = 7.2; Crime = 3.8; Income = 88000 },
    @{ Name = "Lakeside"; Premium = 119000; Transit = 3.1; School = 8.9; Crime = 2.4; Income = 142000 },
    @{ Name = "Oakridge"; Premium = 55000; Transit = 6.9; School = 7.5; Crime = 3.1; Income = 91000 },
    @{ Name = "Maple Heights"; Premium = 27000; Transit = 8.4; School = 6.8; Crime = 4.2; Income = 76000 }
)

$propertyTypes = @(
    @{ Name = "Apartment"; Factor = -32000 },
    @{ Name = "Townhouse"; Factor = 12000 },
    @{ Name = "Villa"; Factor = 86000 },
    @{ Name = "Detached"; Factor = 46000 }
)

$random = [System.Random]::new(20260312)
$rows = New-Object System.Collections.Generic.List[object]

for ($i = 0; $i -lt 1200; $i++) {
    $neighborhood = $neighborhoods[$i % $neighborhoods.Count]
    $propertyType = $propertyTypes[$random.Next(0, $propertyTypes.Count)]
    $area = [Math]::Round(650 + ($random.NextDouble() * (4300 - 650)))
    $bedrooms = [int](Clamp ([Math]::Round($area / 520 + (Get-RandomNormal -Mean 0 -StdDev 0.8 -Random $random))) 1 7)
    $bathrooms = Clamp ([Math]::Round((($bedrooms - 0.3 + $random.NextDouble()) * 2)) / 2) 1 6
    $age = [Math]::Round($random.NextDouble() * 45)
    $distanceToMetro = [Math]::Round([Math]::Max(0.4, $neighborhood.Transit + (Get-RandomNormal -Mean 0 -StdDev 1.4 -Random $random)), 1)
    $schoolRating = [Math]::Round((Clamp ($neighborhood.School + (Get-RandomNormal -Mean 0 -StdDev 0.6 -Random $random)) 4.5 9.9), 1)
    $crimeIndex = [Math]::Round((Clamp ($neighborhood.Crime + (Get-RandomNormal -Mean 0 -StdDev 0.7 -Random $random)) 1.1 8.8), 1)
    $lotSize = [Math]::Round($area * (1.2 + ($random.NextDouble() * (3.4 - 1.2))))
    $garageSpaces = [int](Clamp ([Math]::Round($random.NextDouble() * 3.4)) 0 4)
    $localIncome = [Math]::Round($neighborhood.Income + (Get-RandomNormal -Mean 0 -StdDev 12000 -Random $random))
    $energyScore = [Math]::Round((Clamp ((4.5 + ($random.NextDouble() * (9.6 - 4.5))) - $age * 0.03 + ($random.NextDouble() * 0.6)) 2.5 9.8), 1)
    $noise = Get-RandomNormal -Mean 0 -StdDev 28000 -Random $random
    $viewPremium = if ($neighborhood.Name -eq "Lakeside") { 24000 } else { 0 }
    $densityAdjustment = if ($propertyType.Name -eq "Apartment") { -18000 } elseif ($propertyType.Name -eq "Villa") { 52000 } else { 0 }

    $price =
        50000 +
        ($area * 150) +
        ($bedrooms * 19000) +
        ($bathrooms * 24000) +
        ($lotSize * 18) +
        ($garageSpaces * 11000) +
        ($localIncome * 1.45) +
        ($schoolRating * 18500) +
        ($energyScore * 9000) +
        $neighborhood.Premium +
        $viewPremium +
        $densityAdjustment -
        ($age * 1250) -
        ($distanceToMetro * 5400) -
        ($crimeIndex * 15000) +
        $noise

    $price = [Math]::Round((Clamp $price 95000 1450000))

    $rows.Add([PSCustomObject]@{
        id = "H-{0:D4}" -f ($i + 1)
        neighborhood = $neighborhood.Name
        propertyType = $propertyType.Name
        area = $area
        bedrooms = $bedrooms
        bathrooms = $bathrooms
        age = $age
        distanceToMetro = $distanceToMetro
        schoolRating = $schoolRating
        crimeIndex = $crimeIndex
        lotSize = $lotSize
        garageSpaces = $garageSpaces
        localIncome = $localIncome
        energyScore = $energyScore
        neighborhoodPremium = $neighborhood.Premium
        propertyTypeFactor = $propertyType.Factor
        price = $price
    })
}

$output = Join-Path $PSScriptRoot "housing_dataset.csv"
$rows | Export-Csv -Path $output -NoTypeInformation
Write-Host "Dataset written to $output"

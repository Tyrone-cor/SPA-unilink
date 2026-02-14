<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class AnalyticsExport implements FromArray, ShouldAutoSize, WithStyles, WithTitle
{
    /**
     * @param  array<int, array<string, mixed>>  $data
     * @param  array<string>  $headers
     */
    public function __construct(
        protected array $data,
        protected array $headers,
        protected string $sheetTitle,
        protected string $reportTitle,
        protected int $days,
    ) {}

    /**
     * @return array<int, array<int, mixed>>
     */
    public function array(): array
    {
        $rows = [];

        // Title row
        $rows[] = [$this->reportTitle];
        $rows[] = ["Date Range: Last {$this->days} days"];
        $rows[] = ['Generated: '.now()->timezone(config('app.timezone'))->format('F j, Y g:i A T')];
        $rows[] = []; // blank spacer

        // Column headers
        $rows[] = $this->headers;

        // Data rows
        foreach ($this->data as $row) {
            $rows[] = array_values($row);
        }

        // Summary total row
        $rows[] = []; // blank spacer
        $totals = ['TOTAL'];
        $numericKeys = array_slice(array_keys($this->data[0] ?? []), 1);
        foreach ($numericKeys as $key) {
            $totals[] = array_sum(array_column($this->data, $key));
        }
        if (count($totals) > 1) {
            $rows[] = $totals;
        }

        return $rows;
    }

    public function title(): string
    {
        return $this->sheetTitle;
    }

    /**
     * @return array<int|string, array<string, mixed>>
     */
    public function styles(Worksheet $sheet): array
    {
        $colCount = count($this->headers);
        $lastColLetter = $colCount > 0 ? chr(64 + min($colCount, 26)) : 'A';
        $headerRow = 5;
        $dataCount = count($this->data);
        $summaryRow = $headerRow + $dataCount + 2; // +1 data rows after header, +1 blank

        // Merge title rows across all columns
        if ($colCount > 1) {
            $sheet->mergeCells("A1:{$lastColLetter}1");
            $sheet->mergeCells("A2:{$lastColLetter}2");
            $sheet->mergeCells("A3:{$lastColLetter}3");
        }

        return [
            1 => [
                'font' => ['bold' => true, 'size' => 16],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            ],
            2 => [
                'font' => ['size' => 11, 'color' => ['argb' => 'FF666666']],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            ],
            3 => [
                'font' => ['size' => 10, 'italic' => true, 'color' => ['argb' => 'FF999999']],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            ],
            $headerRow => [
                'font' => ['bold' => true, 'color' => ['argb' => 'FFFFFFFF']],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['argb' => 'FF4472C4'],
                ],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            ],
            $summaryRow => [
                'font' => ['bold' => true],
                'borders' => [
                    'top' => ['borderStyle' => Border::BORDER_DOUBLE],
                ],
            ],
        ];
    }
}

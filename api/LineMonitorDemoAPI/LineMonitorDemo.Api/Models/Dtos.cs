namespace LineMonitorDemo.Api.Models;

public record CarDto(string code, string status, int qtd);

public record CardDto(
    string station,
    string lineType,
    bool isLineStop,
    string workStatus,
    CarDto car
);

public record LineGroupDto(string lineType, List<CardDto> cards);

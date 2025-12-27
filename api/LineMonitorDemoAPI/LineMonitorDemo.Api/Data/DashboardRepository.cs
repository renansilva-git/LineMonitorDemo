using Dapper;
using Microsoft.Data.SqlClient;
using LineMonitorDemo.Api.Models;

namespace LineMonitorDemo.Api.Data;

public class DashboardRepository(IConfiguration cfg)
{
    private string Conn => cfg.GetConnectionString("DefaultConnection")!;

    public async Task<List<LineGroupDto>> GetDashboardAsync()
    {
        const string sql = @"
            SELECT
              t.line      AS lineType,
              t.tacto     AS station,
              CAST(t.lineStop AS bit) AS isLineStop,
              t.workStatus,
              t.car       AS carCode,
              c.status    AS carStatus,
              c.qtd       AS qtd
            FROM dbo.Tacto t
            JOIN dbo.Car c ON c.model = t.car
            ORDER BY t.line, t.tacto;";

        await using var con = new SqlConnection(Conn);
        var rows = (await con.QueryAsync(sql)).ToList();

        var grouped = rows
            .GroupBy(r => (string)r.lineType)
            .Select(g => new LineGroupDto(
                g.Key,
                g.Select(r => new CardDto(
                    (string)r.station,
                    (string)r.lineType,
                    (bool)r.isLineStop,
                    (string)r.workStatus,
                    new CarDto((string)r.carCode, (string)r.carStatus, (int)r.qtd)
                )).ToList()
            ))
            .ToList();

        return grouped;
    }

    public async Task<DateTime> GetLastChangeAsync()
    {
        const string sql = @"
            SELECT MAX(x)
            FROM (
              SELECT MAX(updatedAt) AS x FROM dbo.Tacto
              UNION ALL
              SELECT MAX(updatedAt) AS x FROM dbo.Car
            ) q;";

        await using var con = new SqlConnection(Conn);
        return await con.ExecuteScalarAsync<DateTime>(sql);
    }
}

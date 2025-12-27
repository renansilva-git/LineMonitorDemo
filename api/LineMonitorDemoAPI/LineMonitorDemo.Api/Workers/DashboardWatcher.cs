using Microsoft.AspNetCore.SignalR;
using LineMonitorDemo.Api.Data;
using LineMonitorDemo.Api.Hubs;

namespace LineMonitorDemo.Api.Workers;

public class DashboardWatcher : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IHubContext<DashboardHub> _hub;

    public DashboardWatcher(IServiceScopeFactory scopeFactory, IHubContext<DashboardHub> hub)
    {
        _scopeFactory = scopeFactory;
        _hub = hub;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            using var scope = _scopeFactory.CreateScope();
            var repo = scope.ServiceProvider.GetRequiredService<DashboardRepository>();

            var data = await repo.GetDashboardAsync();

            await _hub.Clients.All.SendAsync("dashboardUpdated", data, stoppingToken);

            await Task.Delay(2000, stoppingToken);
        }
    }
}

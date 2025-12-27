using Microsoft.AspNetCore.Mvc;
using LineMonitorDemo.Api.Data;

[ApiController]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly DashboardRepository _repository;

    public DashboardController(DashboardRepository repository)
    {
        _repository = repository;
    }

    [HttpGet]
    public async Task<IActionResult> GetDashboard()
    {
        var data = await _repository.GetDashboardAsync();
        return Ok(data);
    }
}

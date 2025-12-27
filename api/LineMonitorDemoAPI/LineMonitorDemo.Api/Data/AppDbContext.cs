using Microsoft.EntityFrameworkCore;
using LineMonitorDemo.Api.Models;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options) { }

    public DbSet<Tacto> Tactos => Set<Tacto>();
    public DbSet<Car> Cars => Set<Car>();
}

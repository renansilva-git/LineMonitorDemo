public class Tacto
{
    public int Id { get; set; }
    public string Line { get; set; } = null!;
    public string TactoName { get; set; } = null!;
    public string Car { get; set; } = null!;
    public bool LineStop { get; set; }
    public string WorkStatus { get; set; } = null!;
    public DateTime UpdatedAt { get; set; }
}

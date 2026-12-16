import { ProjectFormProps } from "../../../types/data-manager.types";

export const ProjectForm = ({ formData, setFormData, onSubmit, onCancel, editingItem }: ProjectFormProps) => (
	<div className="card mb-3">
		<div className="card-body">
			<h4 className="card-title">{editingItem ? "Edit Project" : "Add New Project"}</h4>
			<div className="row">
				<div className="col-md-6 mb-3">
					<label className="form-label">Name *</label>
					<input
						type="text"
						className="form-control"
						value={formData.name}
						onChange={e => setFormData({ ...formData, name: (e.target as HTMLInputElement).value })}
						placeholder="Project name"
					/>
				</div>
				<div className="col-md-6 mb-3">
					<label className="form-label">Project Type *</label>
					<select
						className="form-select"
						value={formData.projectType}
						onChange={e => setFormData({ ...formData, projectType: (e.target as HTMLSelectElement).value })}
					>
						<option value="personal">Personal</option>
						<option value="professional">Professional</option>
						<option value="academic">Academic</option>
					</select>
				</div>
			</div>
			<div className="form-check mb-3">
				<input
					type="checkbox"
					className="form-check-input"
					checked={formData.featured}
					onChange={e => setFormData({ ...formData, featured: (e.target as HTMLInputElement).checked })}
					id="project-featured"
					aria-describedby="project-featured-help"
				/>
				<label className="form-check-label" htmlFor="project-featured">
					Feature this project
				</label>
				<div id="project-featured-help" className="form-text">
					Puts it in the large card at the top of Projects. Each type has one, so this replaces the current one.{" "}
					The one you picked last leads the All view.
				</div>
			</div>
			<div className="mb-3">
				<label className="form-label">Description</label>
				<textarea
					className="form-control"
					value={formData.description}
					onChange={e => setFormData({ ...formData, description: (e.target as HTMLTextAreaElement).value })}
					placeholder="Project description"
					rows={3}
				/>
			</div>
			<div className="mb-3">
				<label className="form-label" htmlFor="project-highlights">
					Highlights <span className="text-muted">(optional)</span>
				</label>
				<textarea
					id="project-highlights"
					className="form-control"
					aria-describedby="project-highlights-help"
					value={formData.highlights}
					onChange={e => setFormData({ ...formData, highlights: (e.target as HTMLTextAreaElement).value })}
					placeholder="90% | performance increase"
					rows={3}
				/>
				<div id="project-highlights-help" className="form-text">
					Up to 3, one per line: a short result, a |, then what it means. Without an image, the featured card shows these instead.
				</div>
			</div>
			<div className="row">
				<div className="col-md-6 mb-3">
					<label className="form-label">GitHub URL</label>
					<input
						type="url"
						className="form-control"
						value={formData.githubUrl}
						onChange={e => setFormData({ ...formData, githubUrl: (e.target as HTMLInputElement).value })}
						placeholder="https://github.com/username/repo"
					/>
				</div>
				<div className="col-md-6 mb-3">
					<label className="form-label">Live URL</label>
					<input
						type="url"
						className="form-control"
						value={formData.liveUrl}
						onChange={e => setFormData({ ...formData, liveUrl: (e.target as HTMLInputElement).value })}
						placeholder="https://example.com"
					/>
				</div>
			</div>
			<div className="row">
				<div className="col-md-6 mb-3">
					<label className="form-label">
						Technologies <span className="text-muted">(icon name, comma-separated)</span>
					</label>
					<input
						type="text"
						className="form-control"
						value={formData.technologies}
						onChange={e => setFormData({ ...formData, technologies: (e.target as HTMLInputElement).value })}
						placeholder="e.g. SiReact, SiTypescript, SiJavascript"
					/>
					<div className="form-text">Separate each technology with a comma, e.g. SiReact, SiTypescript, SiJavascript</div>
				</div>
				<div className="col-md-6 mb-3">
					<label className="form-label">Image URL</label>
					<input
						type="url"
						className="form-control"
						value={formData.imageUrl}
						onChange={e => setFormData({ ...formData, imageUrl: (e.target as HTMLInputElement).value })}
						placeholder="https://example.com/image.jpg"
					/>
				</div>
			</div>
			<div className="row">
				<div className="col-md-6 mb-3">
					<label className="form-label">
						NuGet Package ID <span className="text-muted">(optional)</span>
					</label>
					<input
						type="text"
						className="form-control"
						value={formData.nugetPackageId}
						onChange={e => setFormData({ ...formData, nugetPackageId: (e.target as HTMLInputElement).value })}
						placeholder="e.g. Newtonsoft.Json"
					/>
					<div className="form-text">If set, displays NuGet version and download count on the project card</div>
				</div>
			</div>
			<div className="d-flex gap-2">
				<button onClick={onSubmit} className="btn btn-primary">
					{editingItem ? "Update" : "Create"}
				</button>
				<button onClick={onCancel} className="btn btn-secondary">
					Cancel
				</button>
			</div>
		</div>
	</div>
);

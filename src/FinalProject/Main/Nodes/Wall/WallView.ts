import {WallModel} from "./WallModel";
import {TriangleMeshCharacterView} from "../../../Examples";
import {
    ANodeModel,
    ANodeView,
    ATriangleMeshGraphic,
    ATriangleMeshModel,
    ATriangleMeshView,
    V3,
    VertexArray3D
} from "../../../../anigraph";

export class WallView extends ANodeView{
    meshGraphic!:ATriangleMeshGraphic;

    /**
     * Redefine the model getter to return a model with our custom model class
     * @returns {ATriangleMeshModel}
     */
    get model():WallModel{
        return this._model as WallModel;
    }

    /**
     * Creates a new instance for a given model
     * @param model
     * @param args
     * @returns {WallView}
     * @constructor
     */
    static Create(model:ANodeModel, ...args:any[]){
        let view = new this();
        view.setModel(model);
        return view;
    }

    /**
     * Initializer that gets called once the model has been set
     */
    init(){
        this.meshGraphic = new ATriangleMeshGraphic(this.model.verts, this.model.material.threejs);
        this.registerAndAddGraphic(this.meshGraphic);
    }

    /**
     * Update that gets called whenever AObjectState for the model changes
     */
    update(): void {
        this.meshGraphic.setVerts(this.model.verts);
        this.setTransform(this.model.transform);
    }
}



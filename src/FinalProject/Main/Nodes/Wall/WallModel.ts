import {
    ACamera, ACameraModel,
    AMaterial,
    ANodeModel3D,
    ASerializable,
    ATriangleMeshModel, Color,
    NodeTransform3D, Quaternion,
    V2,
    V3, Vec2, Vec3, Vec4,
    VertexArray3D
} from "../../../../anigraph";
import type {TransformationInterface} from "../../../../anigraph";
import {ATexture} from "../../../../anigraph/rendering/ATexture";
import {CharacterModel} from "../../../HelperClasses";

@ASerializable("WallModel")
export class WallModel extends ANodeModel3D{
    /*
    * WallModel includes a mesh and a camera. The mesh gives the geometry and material is rendered on this.
    * The camera is to give the mirror effects. */

    isMirror:boolean = false

    _mesh!:ATriangleMeshModel;
    set mesh(m:ATriangleMeshModel){this._mesh = m}
    get mesh(){return this._mesh}



    static CreateWall(mat:AMaterial, x:number, y:number, z:number, height:number, width:number, alignment:boolean,
                      isMirror:boolean){

        let wall = new this()

        // create and set vertices and transformation
        let verts = WallModel._createVerts(height,width,alignment)

        let transform = new NodeTransform3D(V3(x, y, z),
            Quaternion.RotationZ(0))

        let mesh = new ATriangleMeshModel(verts, transform)
        wall.mesh = mesh

        // set the material for the mesh
        wall.mesh.setMaterial(mat)

        // indicate if this is a mirror
        wall.isMirror = isMirror

        return wall
    }

    // Creates the 4 vertices of a wall
    static _createVerts(height: number, width:number, alignment:boolean){
        let verts = VertexArray3D.CreateForRendering(true, true, false);
        let n = V3(0,1,0)
        let e = 0.05 // thickness of the wall

        // Add vertices for the wall
        if(alignment) {
            // Add vertices for the wall
            verts.addVertex(V3(-0.5 * width - e, e, 0), n, V2(0, 0));
            verts.addVertex(V3(0.5 * width + e, e, 0), n, V2(1, 0));
            verts.addVertex(V3(0.5 * width + e, e, height), n, V2(1, 1));
            verts.addVertex(V3(-0.5 * width - e, e, height), n, V2(0, 1));

            verts.addVertex(V3(-0.5 * width - e, -1 * e, 0), n, V2(0, 0));
            verts.addVertex(V3(0.5 * width + e, -1 * e, 0), n, V2(1, 0));
            verts.addVertex(V3(0.5 * width + e, -1 * e, height), n, V2(1, 1));
            verts.addVertex(V3(-0.5 * width - e, -1 * e, height), n, V2(0, 1));
        } else{
            verts.addVertex(V3(e, -0.5 * width - e, 0), n, V2(0, 0));
            verts.addVertex(V3(e, 0.5 * width + e, 0), n, V2(1, 0));
            verts.addVertex(V3(e, 0.5 * width + e, height), n, V2(1, 1));
            verts.addVertex(V3(e, -0.5 * width - e, height), n, V2(0, 1));

            verts.addVertex(V3( -1 * e, -0.5 * width - e, 0), n, V2(0, 0));
            verts.addVertex(V3( -1 * e, 0.5 * width + e, 0), n, V2(1, 0));
            verts.addVertex(V3( -1 * e, 0.5 * width + e, height), n, V2(1, 1));
            verts.addVertex(V3( -1 * e, -0.5 * width - e, height), n, V2(0, 1));
        }

        // set triangles indices
        // font and back faces
        verts.addTriangleIndices(0,1,2)
        verts.addTriangleIndices(2,3,0)
        verts.addTriangleIndices(4,5,6)
        verts.addTriangleIndices(6,7,4)
        // edges
        verts.addTriangleIndices(0,1,5)
        verts.addTriangleIndices(0,4,5)
        verts.addTriangleIndices(0,4,7)
        verts.addTriangleIndices(7,3,0)
        verts.addTriangleIndices(2,6,3)
        verts.addTriangleIndices(3,7,6)
        verts.addTriangleIndices(1,2,6)
        verts.addTriangleIndices(6,5,1)

        return verts
    }

}





